import assert from "node:assert/strict";
import test from "node:test";
import {suhufShareLinks,watchSuhuf,publicSuhufPage,sharedTarget,visitorItems} from "../app/lib/suhufPosts.mjs";
const post={section:"posts",key:"i-1",network:"youtube",placement:"both",published:true};
const source={...post,section:"youtube"};
const page={visible:true,tabs:["posts","youtube"],items:[post,source]};
test("Shared links select the exact tab even when two copies share a key",()=>{
 assert.equal(sharedTarget(page,"#posts-i-1"),post);
 assert.equal(sharedTarget(page,"#youtube-i-1"),source);
 assert.equal(sharedTarget(page,"#posts-i-2"),null);
});
test("Hidden source, private page, individual hiding and pending approval block shared imports",()=>{
 for(const patch of [{visible:false},{tabs:["posts"]},{hidden:["i-1"]},{items:page.items.map(i=>({...i,published:false}))}]){
   const p={...page,...patch};
   for(const tab of page.tabs){
     assert.equal(sharedTarget(p,"#"+tab+"-i-1"),null);
     assert.deepEqual(visitorItems(p,tab),[]);
   }
 }
});
test("Public contribution links do not need the independent post flag",()=>{
 const row={section:"comments",key:"c-1"};
 assert.equal(sharedTarget({visible:true,tabs:["comments"],items:[row]},"#comments-c-1"),row);
});

test("Public response omits owner fields, hidden aliases, pinned drafts and source-only feed copies",()=>{
 const data={handle:"ada",member:"private",hidden:["c-1"],avatar:"private-path",
   tabs:["posts","youtube","comments","printed"],items:[
     {section:"comments",key:"c-1"},{section:"printed",key:"c-1"},
     {section:"posts",key:"p-1",pinned:true,published:false},
     {...post,placement:"only"},{...source,placement:"only"},
     {section:"books",key:"b-1"}]};
 const result=publicSuhufPage(data,"ada");
 assert.deepEqual(result.items,[data.items[4]]);
 assert.equal(result.avatar,false);
 assert.equal("member" in result||"hidden" in result,false);
 assert.equal(sharedTarget(result,"#youtube-i-1"),data.items[4]);
 assert.equal(publicSuhufPage(data,"other"),null);
 for(const visible of [false,null])assert.equal(publicSuhufPage({...data,visible},"ada"),null);
});

test("Back navigation discards public snapshots and refreshes visibility without losing owner edits",()=>{
 for(const handle of ["ada",null]){
   const events=new EventTarget(),requests=[];
   let cleared=0;
   const stop=watchSuhuf(handle,events,s=>requests.push(s),()=>cleared++);
   const send=(type,persisted)=>events.dispatchEvent(Object.assign(new Event(type),{persisted}));
   send("pageshow",false);
   assert.equal(requests.length,1);
   send("pagehide",true);
   assert.equal(requests[0].aborted,!!handle);
   assert.equal(cleared,handle?1:0);
   send("pageshow",true);
   assert.equal(requests.length,handle?2:1);
   assert.equal(requests.at(-1).aborted,false);
   stop();
   send("pageshow",true);
   assert.equal(requests.at(-1).aborted,true);
 }
});

test("Share options carry only the canonical public profile or exact tab anchor",()=>{
 const origin="https://example.test/path?secret=private#old";
 for(const item of [null,post,source]){
   const {url,targets}=suhufShareLinks(origin,"ada",item);
   assert.equal(url,"https://example.test/@ada"+(item?"#"+item.section+"-i-1":""));
   assert.equal(targets.length,5);
   for(const {href} of targets){
     const link=new URL(href);
     assert.equal(link.protocol,"https:");
     assert.equal(link.hash,"");
     assert.ok([...link.searchParams.values()].includes(url));
     assert.ok(!href.includes("private"));
   }
 }
});

test("Suhuf sekmesine dönünce gizlenen içerik yeniden denetlenir, sahibin düzenlemesi korunur",()=>{
 for(const handle of ["ada",null]){
   const events=new EventTarget(),requests=[];
   events.document=new EventTarget();
   let cleared=0;
   const stop=watchSuhuf(handle,events,signal=>requests.push(signal),()=>cleared++);
   function switchTab(hidden){
     events.document.hidden=hidden;
     events.document.dispatchEvent(new Event("visibilitychange"));
   }
   switchTab(true);
   assert.equal(requests[0].aborted,!!handle);
   assert.equal(cleared,handle?1:0);
   events.dispatchEvent(Object.assign(new Event("pagehide"),{persisted:true}));
   events.dispatchEvent(Object.assign(new Event("pageshow"),{persisted:true}));
   assert.equal(cleared,handle?1:0);
   assert.equal(requests.length,1);
   switchTab(false);switchTab(false);
   events.dispatchEvent(Object.assign(new Event("pageshow"),{persisted:true}));
   assert.equal(requests.length,handle?2:1);
   assert.equal(requests.at(-1).aborted,false);
   stop();
   switchTab(true);switchTab(false);
   assert.equal(requests.length,handle?2:1);
 }
});
test("Aynı aktarımın iki sekmesi ayrı adresler taşır ve gizlenen kopya açılamaz",()=>{
 const origin="https://example.test";
 const links=[post,source].map(item=>new URL(suhufShareLinks(origin,"ada",item).url).hash);
 assert.notEqual(...links);
 const updated={...page,tabs:["youtube"]};
 assert.equal(sharedTarget(updated,links[0]),null);
 assert.equal(sharedTarget(updated,links[1]),source);
});

import {currentQuote} from "../app/lib/suhufPosts.mjs";
test("Alıntı kaydedilirken sadece güncel ve aynı kaynağa ait önizleme gösterilir",async()=>{
 const ref={key:"p-src",excerpt:"Yeni metin"};
 const db={rpc:async(name,args)=>{
   assert.equal(name,"suhuf_quote_preview");assert.equal(args.p_post,"src");
   return {data:ref};
 }};
 assert.deepEqual(await currentQuote(db,"src"),{quoted:true,reference:ref});
 assert.deepEqual(await currentQuote(db,null),{quoted:false,reference:null});
 for(const result of [{data:null},{data:ref,error:{}},{data:{key:"p-other"}}]){
   assert.deepEqual(await currentQuote({rpc:async()=>result},"src"),{quoted:true,reference:null});
 }
 assert.deepEqual(await currentQuote({},"src"),{quoted:true,reference:null});
});

import {independentDraft,postInput} from "../app/lib/suhufPosts.mjs";
test("Kaynağı kapanan yeni alıntı yalnız yazarın kendi dosyası ve metniyle taslak olur",()=>{
 const file=new Blob(["kişisel ses"]);
 const draft={revision:0,key:"p-"+crypto.randomUUID(),quoted:true,quoteId:"hidden-source",
   reference:null,kind:"note",title:"Başlık",body:"Kendi yazım",source:"",published:true,pinned:false,
   media:"audio",localFile:file,handle:"hidden-user"};
 const saved=independentDraft(draft);
 assert.equal(saved.localFile,file);
 assert.equal(saved.body,draft.body);
 assert.equal(saved.media,"audio");
 assert.equal(postInput(saved).published,false);
 assert.equal(JSON.stringify(saved).includes("hidden-"),false);
 assert.equal(independentDraft({...draft,localFile:null}).media,null);
 assert.deepEqual(visitorItems({...page,items:[saved]},"posts"),[]);
 for(const patch of [{revision:1},{quoted:false},{quoteId:null},{reference:{excerpt:"Kaynak"}}])
   assert.equal(independentDraft({...draft,...patch}),null);
});

import {liveQuote} from "../app/lib/suhufPosts.mjs";
test("Open quotes follow edits and lose withdrawn excerpts without copying them into the draft",()=>{
 const row={key:"p-original",section:"posts",published:true,body:"Yeni metin"};
 const view={visible:true,handle:"ada",tabs:["posts"],items:[row]};
 assert.equal(liveQuote(view,"original").excerpt,"Yeni metin");
 for(const current of [null,{...view,visible:false},{...view,hidden:[row.key]},{...view,tabs:[]},
   {...view,items:[{...row,published:false}]},{...view,items:[]}]){
   assert.equal(liveQuote(current,"original"),null);
 }
 const excerpt="a".repeat(349)+"🌹";
 assert.deepEqual(liveQuote({...view,items:[{...row,body:excerpt+"!"}]},"original"),{handle:"ada",excerpt,more:true});
});

test("Arka planda açılan Suhuf bağlantısı doğrulanmadan eski gönderiyi göstermez",()=>{
 const events=new EventTarget(),requests=[];
 events.document=new EventTarget();
 let shown=null;
 function visibility(hidden){
   events.document.hidden=hidden;
   events.document.dispatchEvent(new Event("visibilitychange"));
 }
 visibility(true);
 const stop=watchSuhuf("ada",events,signal=>requests.push(data=>{
   if(!signal.aborted)shown=sharedTarget(data,"#posts-i-1");
 }),()=>{shown=null});
 assert.equal(requests.length,0);
 visibility(false);
 requests[0](page);
 assert.equal(shown,post);
 visibility(true);
 visibility(false);
 assert.equal(shown,null);
 requests[1]({...page,hidden:["i-1"]});
 requests[0](page);
 assert.equal(shown,null);
 stop();
});

import {quoteReview} from "../app/lib/suhufPosts.mjs";
test("Alıntı reddedilince eski önizleme kullanılamaz, yeni doğrulamada yazı korunur",()=>{
 const draft={quoted:true,revision:0,quoteId:"initial",kind:"note",body:"Yazım",title:"",pinned:false};
 const source={excerpt:"Alıntı"};
 for(const ref of [null,source]){
   const state=quoteReview(draft,ref,source);
   assert.equal(state.blocked,true);
   assert.equal(state.reference,null);
   assert.equal(state.rescue.body,draft.body);
   assert.equal(state.rescue.published,false);
   assert.equal("quoteId" in state.rescue,false);
 }
 const refreshed={...source};
 assert.deepEqual(quoteReview(draft,refreshed,source),{reference:refreshed,blocked:false,rescue:null});
 assert.equal(quoteReview({...draft,revision:1},null,null).blocked,false);
 assert.equal(quoteReview({quoted:false},undefined,null).blocked,false);
});

import {shelfCards} from "../app/lib/suhufPosts.mjs";
test("Kitaplık kartı yalnız eseri gösterir, nüsha ve mühür alanları bağlantıya taşınmaz",()=>{
 const card={section:"books",key:"b-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",title:"Devlet",body:"Platon",added:null};
 const raw={...card,member:"example",seal_code:"demo",product_number:"sample",added:"date",link:"private"};
 const items=[raw,{...raw,seal_code:"other"},{...raw,key:"p-1"},{...raw,body:{seal_code:"demo"}}];
 assert.deepEqual(shelfCards(items),[card]);
 const data={handle:"ada",tabs:["books"],items};
 const hash="#books-"+card.key;
 assert.deepEqual(sharedTarget(publicSuhufPage(data,"ada"),hash),card);
 for(const patch of [{hidden:[card.key]},{tabs:["posts"]}]){
   assert.equal(sharedTarget(publicSuhufPage({...data,...patch},"ada"),hash),null);
 }
});

import {invalidateSuhuf} from "../app/lib/suhufPosts.mjs";
test("Suhuf görünürlüğü kaydedilince açık ziyaretçi sayfası yenilenir, düzenleyici korunur",()=>{
 const channels=new Set(),sent=[];
 class Channel{
   constructor(){channels.add(this)}
   postMessage(data){sent.push(data);for(const c of channels)if(c!==this)c.onmessage?.({data})}
   close(){channels.delete(this)}
 }
 const win=Object.assign(new EventTarget(),{document:new EventTarget(),BroadcastChannel:Channel});
 const seen=[],owner=[];
 let cleared=0;
 const stopOwner=watchSuhuf(null,win,s=>owner.push(s),()=>assert.fail());
 const stop=watchSuhuf("ada",win,s=>seen.push(s),()=>cleared++);
 invalidateSuhuf(win);
 assert.deepEqual(sent,["refresh"]);
 assert.equal(cleared,1);
 assert.ok(seen[0].aborted&&!seen[1].aborted);
 win.document.hidden=true;
 win.document.dispatchEvent(new Event("visibilitychange"));
 invalidateSuhuf(win);
 assert.equal(seen.length,2);
 win.document.hidden=false;
 win.document.dispatchEvent(new Event("visibilitychange"));
 assert.equal(seen.length,3);
 assert.equal(owner.length,1);
 assert.equal(owner[0].aborted,false);
 stop();stopOwner();
 assert.equal(channels.size,0);
 assert.doesNotThrow(()=>invalidateSuhuf({get BroadcastChannel(){throw Error()}}));
});
