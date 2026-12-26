import test from "node:test";
import assert from "node:assert/strict";
import {importFields} from "../app/lib/suhufSources.mjs";
test("Only known networks, explicit public placement and normalized links are imported",()=>{
 const input={network:"youtube",link:"https://www.youtube.com/watch?v=abc&si=q&utm_source=ad#test",member:"ignored"};
 const parsed=importFields(input);
 assert.equal(parsed.p_external,"https://www.youtube.com/watch?v=abc");
 assert.equal(parsed.p_public,false);
 assert.equal(parsed.member,undefined);
 assert.equal(importFields({...input,visibility:"public"}).p_public,true);
 for(const link of ["https://youtube.com.fake.invalid/x","javascript:alert(1)","https://oops@youtube.com/","https://reddit.com/"])assert.equal(importFields({...input,link}),null);
 assert.equal(importFields({...input,network:"constructor"}),null);
 assert.equal(importFields({...input,body:"x".repeat(20001)}),null);
});

import {placementPreview} from "../app/lib/suhufSources.mjs";
test("Aktarım örneği kaynak gizliliğine ve sekme sırasına uyar",()=>{
 for(const source of ["x","reddit","facebook","youtube"]){
   const page={visible:true,tabs:["posts",source]};
   assert.deepEqual(placementPreview(page,source,"both",true),page.tabs);
   assert.deepEqual(placementPreview(page,source,"only",true),[source]);
   assert.deepEqual(placementPreview(page,source,"draft",true),["draft"]);
   assert.deepEqual(placementPreview(page,source,"both",false),["draft"]);
   assert.deepEqual(placementPreview({...page,visible:false},source,"both",true),[]);
   assert.deepEqual(placementPreview({...page,tabs:["posts"]},source,"both",true),[]);
   assert.deepEqual(placementPreview({...page,tabs:[source]},source,"both",true),[source]);
 }
});

import {importExample,sourceSession} from "../app/lib/suhufSources.mjs";
test("Örnek aktarım onayı ve taslağa dönüş gerçek sekme görünürlüğünü izler",()=>{
 const page={visible:true,tabs:["youtube","posts"]};
 const preview=(decision,p=page)=>importExample(p,"youtube","both",false,decision).visibleIn;
 assert.deepEqual(preview(null),["draft"]);
 assert.deepEqual(preview("only"),["youtube"]);
 assert.deepEqual(preview("both"),page.tabs);
 assert.deepEqual(preview("both",{...page,tabs:["posts"]}),[]);
 assert.deepEqual(preview("only",{...page,visible:false}),[]);
 assert.deepEqual(preview("draft"),["draft"]);
});
test("Kaynak tercihleri yalnız formun ait olduğu üye oturumunda değişir",()=>{
 assert.ok(sourceSession("a","a"));
 for(const pair of [["a","b"],[null,null],[undefined,"b"],["",""]])
   assert.equal(sourceSession(...pair),false);
});

import {readFileSync} from "node:fs";
import {matchesReader,readerHeaders} from "../app/lib/readerReplies.mjs";
for(const route of ["suhuf","suhuf-import"]){
 test(route+" private reads and edits reject replaced sessions before accessing records or request bodies",async()=>{
  const src=readFileSync(new URL("../app/api/"+route+"/route.js",import.meta.url),"utf8")
    .replace(/^import .*$/gm,"").replaceAll("export async function","async function");
  const active={userId:"writer",sessionId:"new"};
  const handlers=Function("auth","matchesReader","classicDb","previewSealsOnly","importEnabled","process",
    src+"\nreturn {GET,POST}")(async()=>active,matchesReader,()=>({}),()=>false,()=>true,
      {env:{VERCEL_ENV:"preview",KEVSER_SUHUF:"enabled"}});
  for(const expected of [{},readerHeaders("writer","old"),readerHeaders("other","new")]){
   const req={url:"https://preview.invalid/api/"+route,headers:new Headers({origin:"https://preview.invalid",...expected})};
   for(const fn of Object.values(handlers))assert.equal((await fn(req)).status,409);
  }
  const req={url:"https://preview.invalid/api/"+route,headers:new Headers({origin:"https://preview.invalid",
     ...readerHeaders("writer","new"),"content-length":"5000000"})};
  if(route==="suhuf")assert.equal((await handlers.POST(req)).status,413);
  else assert.equal((await handlers.POST({...req,headers:new Headers()})).status,403);
 });
}

import {mediaScope,ownsScope} from "../app/lib/suhufMediaScope.mjs";
test("Private Suhuf images and attachments require the same authenticated session",()=>{
 const owner={userId:"writer",sessionId:"example-session"};
 const params=new URLSearchParams({scope:mediaScope(owner)});
 assert.equal(ownsScope(params,owner),true);
 assert.equal(ownsScope(params,{...owner,sessionId:"renewed"}),false);
 assert.equal(ownsScope(params,{...owner,userId:"second"}),false);
 assert.equal(ownsScope(params,{}),false);
 assert.equal(ownsScope(new URLSearchParams(),owner),false);
 assert.equal(ownsScope(new URLSearchParams(),{}),false);
 assert.ok(!params.toString().includes(owner.sessionId));
});

test("Public post media never borrows the signed-in owner's privileges",async()=>{
 const src=readFileSync(new URL("../app/api/suhuf-post/route.js",import.meta.url),"utf8")
   .replace(/^import .*$/gm,"").replaceAll("export async function","async function");
 const owner={userId:"writer",sessionId:"example-session"},seen=[];
 const db={rpc:async(_,args)=>{seen.push(args.p_viewer);return {error:true}}};
 const get=Function("auth","ownsScope","classicDb","previewSealsOnly","validId","process",src+"\nreturn GET")(
  async()=>owner,ownsScope,()=>db,()=>false,()=>true,{env:{VERCEL_ENV:"preview",KEVSER_SUHUF:"enabled"}});
 const url="https://preview.invalid/api/suhuf-post?id=example";
 await get({url});
 assert.equal((await get({url:url+"&scope=stale"})).status,404);
 await get({url:url+"&scope="+mediaScope(owner)});
 assert.deepEqual(seen,[null,"writer"]);
});

import {savedImportVisibility,changeImport} from "../app/lib/suhufSources.mjs";
import {visitorItems} from "../app/lib/suhufPosts.mjs";
test("Yeni aktarım tercihi önceki taslağı yayımlamaz, onay ve gizleme her iki kopyayı etkiler",()=>{
 const draft={key:"i-1",network:"youtube",section:"youtube",placement:"draft",published:false};
 const page={visible:true,tabs:["posts","youtube"],hidden:[],items:[draft]};
 for(const mode of ["only","both","draft"]){
   const next={...page,mode};
   assert.match(savedImportVisibility(next,draft),/Taslak/);
   assert.equal(visitorItems(next,"posts").length+visitorItems(next,"youtube").length,0);
 }
 const items=changeImport(page.items,draft,"both"),approved=items[0];
 for(const [patch,count,label] of [[{},2,/ana akışı ve YouTube/],[{hidden:["i-1"]},0,/gizlendi/],
   [{tabs:["posts"]},0,/Kaynak sekmesi gizli/],[{visible:false},0,/sayfanız gizli/],[{tabs:["youtube"]},1,/yerler · YouTube sekmesi$/]]){
   const view={...page,items,...patch};
   assert.match(savedImportVisibility(view,approved),label);
   assert.equal(visitorItems(view,"youtube").length+visitorItems(view,"posts").length,count);
 }
 assert.deepEqual(changeImport(items,approved,"draft"),[draft]);
});
