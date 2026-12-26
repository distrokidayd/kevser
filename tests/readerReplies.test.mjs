import test from "node:test";
import assert from "node:assert/strict";
import {rankedReplies,publicReply,canShowReplyForm} from "../app/lib/readerReplies.mjs";
test("Yanıtlar yalnızca ilgili katkıya aittir, puan eşitse yeni yanıt öndedir",()=>{
 const rows=[{id:"old",score:3,created_at:"2025-01-01"},{id:"new",score:3,created_at:"2026-01-01",status:"active"},
 {id:"later",created_at:"2026-12-01"},{id:"top",score:7},{id:"down",score:-3},
 {id:"hidden",score:999,status:"suspended"},{id:"removed",status:"removed"}];
 const threads=[{contribution_id:"a",discussion_replies:rows},{contribution_id:"b",discussion_replies:[{score:20}]}];
 assert.deepEqual(rankedReplies(threads,"a").map(r=>r.id),["top","new","old","later","down"]);
 assert.equal(rows[0].id,"old");
});
test("Sunucu yalnızca mevcut sayısal puanı ve açık alanları döndürür",()=>{
 const row=publicReply({id:1,score:0,request_id:"secret",note:"private"});
 assert.equal(row.score,0);
 assert.ok(!("request_id" in row||"note" in row));
 for(const score of [null,undefined,"5",Infinity])assert.ok(!("score" in publicReply({score})));
});
test("Yanıt yazma yalnızca giriş yapılan kaynak baskıdaki güncel katkıda gösterilir",()=>{
 const ctx={userId:"a",isLoaded:true,editionKey:"246-fa"};
 const row={id:1,origin:"246-fa"};
 assert.ok(canShowReplyForm(row,ctx));
 for(const patch of [{userId:null},{isLoaded:false},{sample:true},{trialVotes:true},{editionKey:"246-en"}])
   assert.ok(!canShowReplyForm(row,{...ctx,...patch}));
 for(const patch of [{edition:2},{type:"translation"},{id:null}])
   assert.ok(!canShowReplyForm({...row,...patch},ctx));
});

import {suspendedReplies} from "../app/lib/readerReplies.mjs";
test("Askıdaki yanıtlar sadece sahibinin ayrı listesinde görünür ve sıralama puanına katılmaz",()=>{
 const rows=[
   {id:"a",status:"active",user_id:"reader",score:5},
   {id:"b",status:"suspended",user_id:"reader",score:100,appeal:{state:"open",end:10}},
   {id:"c",status:"suspended",user_id:"other",score:22},
   {id:"d",root_reply_id:"a",status:"suspended",user_id:"reader",score:70,appeal:{state:"sent"}}
 ];
 const threads=[{contribution_id:"main",discussion_replies:[...rows,rows[1]]}];
 assert.deepEqual(suspendedReplies(threads,null),[]);
 assert.deepEqual(suspendedReplies(threads,"reader").map(r=>r.id),["b","d"]);
 assert.deepEqual(suspendedReplies(threads,"other").map(r=>r.id),["c"]);
 assert.deepEqual(rankedReplies(threads,"main").map(r=>r.score),[5]);
});

import {activeDiscussions,currentReaderView} from "../app/lib/readerReplies.mjs";
test("Askıya alınan ana katkı, açık kart, arşiv ve yanıtlardan güncellemede çıkar",()=>{
 const row={id:"a",status:"active",score:10,content:"önceki metin"};
 const held={...row,status:"suspended"};
 const archive={...row,id:"b",edition:2};
 const list={list:[row]};
 const card={row,parent:list};
 const answer={answer:{id:"reply"},parent:card};
 const threads=[{contribution_id:"a",discussion_replies:[{id:"reply",score:20}]}];
 const visible=activeDiscussions(threads,[held]);
 assert.deepEqual(rankedReplies(visible,"a"),[]);
 for(const view of [card,answer,{details:row,parent:card}]){
   const current=currentReaderView(view,[held],[archive]);
   assert.ok(current.missing);
   assert.doesNotMatch(JSON.stringify(current),/önceki metin/);
 }
 assert.deepEqual(currentReaderView({list:[archive]},[],[]).list,[]);
 assert.deepEqual(currentReaderView(list,[],[{...row,edition:2}]).list,[]);
 const restored={...row,score:50};
 assert.equal(currentReaderView(answer,[restored]).parent.row.score,50);
 assert.equal(activeDiscussions(threads,[restored]).length,1);
});

import {watchReaderReturn} from "../app/lib/readerReplies.mjs";
test("Sayfaya dönüşte tek yenileme yapılır, ayrılınca bekleyen işlem iptal edilir",()=>{
 const win=new EventTarget(),doc=new EventTarget(),queue=new Map();
 let next=0,calls=0;
 win.setTimeout=fn=>{queue.set(++next,fn);return next};
 win.clearTimeout=id=>queue.delete(id);
 const stop=watchReaderReturn(win,doc,()=>calls++);
 const visible=state=>{doc.visibilityState=state;doc.dispatchEvent(new Event("visibilitychange"))};
 const restore=()=>win.dispatchEvent(Object.assign(new Event("pageshow"),{persisted:true}));
 doc.visibilityState="visible";
 win.dispatchEvent(new Event("pageshow"));
 assert.equal(queue.size,0);
 visible("hidden");assert.equal(queue.size,0);
 visible("visible");restore();assert.equal(queue.size,1);
 queue.get(next)();queue.clear();assert.equal(calls,1);
 restore();visible("hidden");assert.equal(queue.size,0);
 visible("visible");stop();restore();visible("visible");
 assert.equal(queue.size,0);assert.equal(calls,1);
});

import {readerHeaders,matchesReader} from "../app/lib/readerReplies.mjs";
test("Okur alanında oturum değişirse önceki sekmeye özel yanıt verisi dönmez",()=>{
 const headers=new Headers(readerHeaders("a","s1"));
 assert.equal(matchesReader(headers,{userId:"a",sessionId:"s1"}),true);
 for(const other of [{userId:"a",sessionId:"s2"},{userId:"b",sessionId:"s1"},{}, {userId:"a"}])
   assert.equal(matchesReader(headers,other),false);
 const guest=new Headers(readerHeaders(null,null));
 assert.equal(matchesReader(guest,{}),true);
 assert.equal(matchesReader(guest,{userId:"a",sessionId:"s1"}),false);
});

import {readFileSync} from "node:fs";
import {sameVoter} from "../app/lib/voteReturn.mjs";
for(const route of ["vote-reply","vote-contribution","withdraw-reader-item","respond-to-reply","contribution-media","reply-media","book-translations","create-contribution","joinDiscussion"]){
 test(route+" checks session before reading uploads or text",async()=>{
   const join=route==="joinDiscussion";
   const path=join?"lib/joinDiscussion.js":"api/"+route+"/route.js";
   const src=readFileSync(new URL("../app/"+path,import.meta.url),"utf8")
    .replace(/^import .*$/gm,"").replaceAll("export async function","async function");
   const active={userId:"sample",sessionId:"current"};
   const send=Function("sameVoter","auth","previewSealsOnly","replyMediaEnabled","matchesReader","classicDb","submissionMatches","process",
     src+"\nreturn "+(join?"joinDiscussion":"POST"))(sameVoter,async()=>active,()=>false,()=>true,matchesReader,()=>({}),()=>false,{env:{VERCEL_ENV:"preview",KEVSER_REPLY_AUTHOR:"enabled",KEVSER_REPLY_VOTES:"enabled",KEVSER_OWNER_REMOVAL:"enabled"}});
   let reads=0;
   const body=async()=>{reads++;return null};
   const request=headers=>({url:"https://test.invalid/api/"+route,headers:new Headers({
      origin:"https://test.invalid","x-kevser-media":route==="reply-media"?"reply":"publish",...headers
    }),formData:body,json:body});
   for(const headers of [{},readerHeaders("sample","old"),readerHeaders("other","current")]){
     assert.equal((await send(request(headers),true)).status,409);
     if(join)assert.equal((await send(request(headers),false)).status,409);
   }
   assert.equal(reads,0);
   const accepted=request(readerHeaders("sample","current"));
   if(route.includes("media")){
     accepted.headers.set("content-length","6000000");
     assert.equal((await send(accepted)).status,413);
   }else{
     assert.equal((await send(accepted,true)).status,["respond-to-reply","withdraw-reader-item"].includes(route)?400:409);
     assert.equal(reads,1);
   }
 });
}

import {readerSnapshot,visibleThread,groupSeries} from "../app/lib/readerReplies.mjs";
test("Arşiv penceresi eski yanıtı saklamaz, silinen ve askıdaki diziler güncel kayıtla çözülür",()=>{
 const row={id:"a",status:"active",edition:2,content:"eski katkı",score:280};
 const root={id:"r",user_id:"eski yazar",content:"eski yanıt",score:10,status:"active"};
 const child={id:"c",root_reply_id:"r",content:"devam",score:2,status:"active"};
 const card={row,parent:{title:"2. baskı",list:[row]}};
 const snapshot=readerSnapshot({title:"Yanıt",answer:{...root,series:[child]},parent:card});
 assert.doesNotMatch(JSON.stringify(snapshot),/eski|devam|score/);
 assert.doesNotMatch(JSON.stringify(readerSnapshot({details:row,parent:card})),/eski/);
 const current=currentReaderView(snapshot,[],[{...row,content:"güncel"}]);
 assert.equal(current.parent.parent.list[0].content,"güncel");
 function resolve(status){
   const thread=visibleThread({contribution_id:"a",started_by:root.user_id,discussion_replies:[{...root,status},child]},null);
   return groupSeries(rankedReplies([thread],current.parent.row.id)).find(r=>r.id===current.answer.id);
 }
 assert.equal(resolve("active").overall,12);
 assert.equal(resolve("suspended"),undefined);
 const removed=resolve("withdrawn");
 assert.equal(removed.overall,2);
 assert.doesNotMatch(JSON.stringify(removed),/eski/);
 assert.equal(currentReaderView(snapshot,[],[]).missing,true);
});

for(const route of ["report-content","create-appeal","get-reports","vote-report","admin/resolve-appeal"]){
 test(route+" rejects a previous session before loading the review or reading a decision",async()=>{
   const src=readFileSync(new URL("../app/api/"+route+"/route.js",import.meta.url),"utf8")
     .replace(/^import .*$/gm,"").replaceAll("export async function","async function");
   const active={userId:"member",sessionId:"new"};
   const send=Function("auth","previewSealsOnly","matchesReader","process",
     src+"\nreturn "+(route==="get-reports"?"GET":"POST"))(async()=>active,()=>false,matchesReader,{env:{ADMIN_USER_ID:"member"}});
   let reads=0;
   for(const headers of [{},{"x-kevser-member":"member"},readerHeaders("member","old"),readerHeaders("other","new")]){
     const result=await send({headers:new Headers(headers),json:async()=>{reads++;return {}}});
     assert.equal(result.status,409);
   }
   assert.equal(reads,0);
 });
}

test("Şikâyet medyası yalnız güncel oturumda incelenir, kitap medyası ayrı kalır",async()=>{
 const src=readFileSync(new URL("../app/api/contribution-media/route.js",import.meta.url),"utf8")
   .replace(/^import .*$/gm,"").replaceAll("export async function","async function");
 let active={userId:"test",sessionId:"current"},calls=0;
 const get=Function("auth","previewSealsOnly","matchesReader","classicDb","reportMedia","readerMedia","process",src+"\nreturn GET")(
   async()=>active,()=>false,matchesReader,()=>{calls++;return {}},
   async(_,report,member)=>({report,member}),async()=>({public:true}),{env:{VERCEL_ENV:"preview"}});
 const request=(headers={},query="report=demo")=>get(new Request("https://example.invalid/?"+query,{headers}));
 for(const headers of [{},{"x-kevser-member":"test"},readerHeaders("test","old"),readerHeaders("other","current")]){
   const res=await request(headers);
   assert.equal(res.status,404);
   assert.equal(res.headers.get("cache-control"),"private, no-store");
 }
 assert.equal(calls,0);
 assert.deepEqual(await (await request(readerHeaders("test","current"))).json(),{report:"demo",member:"test"});
 active={};
 assert.equal((await request()).status,404);
 assert.equal(calls,1);
 assert.deepEqual(await (await request({},"book=demo&id=item")).json(),{public:true});
});
