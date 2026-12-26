import test from "node:test";
import assert from "node:assert/strict";
import {studioSession,planKey,readPlan,savePlan,deadline,extensionOffer} from "../app/lib/studioPlan.mjs";
const job={id:"246",start:100,extended:false},books=[job],day=86400000;
test("Preview plans separate guests and members while existing publisher plans stay accessible",()=>{
 assert.equal(planKey("a",false,"b",true),null);
 assert.equal(planKey("a",false,"a",true),"kevser-studio-work:a");
 assert.equal(planKey("a",true,"a",false),null);
 assert.equal(new Set(["a","b",null].map(id=>planKey("demo",true,id,true))).size,3);
});
test("Plan cannot overwrite another tab or an unreadable record",()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 savePlan(storage,"a",null,job,books);
 assert.throws(()=>savePlan(storage,"a",null,null,books));
 assert.deepEqual(readPlan(storage,"a",books),job);
 assert.equal(readPlan(storage,"b",books),null);
 map.set("a","{}");
 assert.throws(()=>savePlan(storage,"a",job,null,books));
 assert.equal(map.get("a"),"{}");
});
test("Five days extend the original deadline only",()=>{
 assert.equal(deadline(job,100).remaining,15);
 assert.equal(deadline(job,100+15*day).remaining,0);
 assert.equal(deadline({...job,extended:true},100+15*day).remaining,5);
 assert.equal(deadline({...job,extended:true},100+21*day).remaining,0);
});

test("Late studio extension keeps the original clock and cannot offer an expired period",()=>{
 const end=job.start+20*day;
 const offer=extensionOffer(job,end-1);
 assert.equal(offer.end,end);
 assert.equal(offer.next.start,job.start);
 assert.equal(offer.next.extended,true);
 assert.equal(extensionOffer(offer.next,end-1),null);
 assert.equal(extensionOffer(job,end),null);
 assert.equal(extensionOffer(job,end+day),null);
 assert.equal(extensionOffer(null,end),null);
 assert.equal(job.extended,false);
});

test("Stüdyo hesap değişiminde yayıncı masasını ve kişisel düzenleyici bağlantısını kapatır",()=>{
 const publisher={account:"a",approvedSession:"current",ownerLink:"https://example.invalid/desk"};
 const signed={userId:"a",isLoaded:true,sessionId:"current"};
 for(const sessionId of [null,undefined,"old"])assert.equal(studioSession(publisher,{...signed,sessionId}),null);
 assert.equal(studioSession({...publisher,approvedSession:undefined},signed),null);
 assert.ok(studioSession({demo:true},{userId:null,isLoaded:true}));
 assert.equal(studioSession(publisher,{...signed,isLoaded:false}),null);
 for(const userId of [null,undefined,"b"])assert.equal(studioSession(publisher,{...signed,userId}),null);
 const live=studioSession(publisher,signed);
 assert.equal(live.ownerLink,publisher.ownerLink);
 assert.equal(live.member,JSON.stringify(["publisher","a"]));
 const demo={...publisher,demo:true};
 const sessions=["a","b",null].map(userId=>studioSession(demo,{...signed,userId}));
 assert.ok(sessions.every(s=>s.ownerLink===null));
 assert.equal(sessions[2].member,null);
 assert.equal(new Set([live,...sessions].map(s=>s.member)).size,4);
 assert.equal(new Set([live,...sessions].map(s=>s.planId)).size,4);
});

import {watchPlan,planTickDelay,planTimeLeft} from "../app/lib/studioPlan.mjs";
test("Çalışma takvimi başlangıç saatine göre on beşinci ve yirminci günde güncellenir",()=>{
 for(const extended of [true,false]){
   const plan={...job,extended};
   for(const days of [1,14,15,19,20]){
     const at=job.start+day*days;
     const boundary=days===20||days===19||(!extended&&(days===14||days===15));
     assert.equal(planTickDelay(plan,at-1),boundary?1:2);
     assert.equal(planTickDelay(plan,at),days===20?null:1);
   }
 }
 assert.equal(planTickDelay(null,job.start),null);
});
test("Stüdyo geri dönüşte planı okur, diğer hesap ve misafir sekmesi değişikliklerini ayırır",()=>{
 const win=new EventTarget(),doc=new EventTarget(),storage={},calls=[];
 const key=planKey("a",false,"a",true);
 const stop=watchPlan(win,doc,key,()=>storage,changed=>calls.push(changed));
 function dispatch(type,props){win.dispatchEvent(Object.assign(new Event(type),props))}
 dispatch("storage",{key:"kevser-studio-work:b",storageArea:storage});
 dispatch("storage",{key:null,storageArea:{}});
 dispatch("pageshow",{persisted:false});
 doc.hidden=true;doc.dispatchEvent(new Event("visibilitychange"));
 assert.deepEqual(calls,[]);
 doc.hidden=false;doc.dispatchEvent(new Event("visibilitychange"));
 dispatch("pageshow",{persisted:true});
 dispatch("storage",{key,storageArea:storage});
 dispatch("storage",{key:null,storageArea:storage});
 stop();
 dispatch("pageshow",{persisted:true});
 doc.dispatchEvent(new Event("visibilitychange"));
 dispatch("storage",{key,storageArea:storage});
 assert.deepEqual(calls,[false,false,true,true]);
});

test("Geç uzatmada kalan saatler ilk bitiş tarihine göre gösterilir",()=>{
 const end=job.start+20*day;
 assert.equal(planTimeLeft(end,end-90*60000),"1 saat 30 dakika kaldı");
 assert.equal(planTimeLeft(end,end-45000),"Bir dakikadan az kaldı");
 assert.equal(planTimeLeft(end,end),"Süre doldu");
 assert.equal(planTimeLeft(end,end-2*day),"2 gün kaldı");
 assert.equal(planTimeLeft(end,end-day-100),"1 gün kaldı");
 assert.equal(planTimeLeft(end,end-day-7200000),"1 gün 2 saat kaldı");
 assert.equal(planTickDelay(job,end-day-1800000),1800000);
 assert.equal(planTickDelay(job,end-45000),45000);
 assert.equal(planTickDelay(job,end-90000),30001);
 assert.equal(planTickDelay(job,end-1),1);
});

import {comparisonSource,rememberComparison} from "../app/lib/studioPlan.mjs";
test("Çeviri araması planı sabitlemez, elle seçilen baskı ayrı kalır",()=>{
 const a={editionId:"246-en"},b={editionId:"246-en-b"},shelf=[a,b];
 const initial={positions:new Map()};
 const memory=rememberComparison(initial,a.editionId,{query:"gül"});
 assert.equal(initial.positions.size,0);
 assert.deepEqual(comparisonSource(memory,shelf,b),{option:"plan",selected:b.editionId,missing:false});
 assert.equal(comparisonSource(memory,shelf,null).selected,"");
 const pinned={...memory,edition:a.editionId};
 assert.equal(comparisonSource(pinned,shelf,b).selected,a.editionId);
 assert.deepEqual(comparisonSource(pinned,[b],b),{option:"",selected:"",missing:true});
 assert.equal(comparisonSource({...pinned,edition:""},shelf,b).selected,"");
 const back=rememberComparison({...pinned,edition:null},b.editionId,{query:"gece"});
 assert.equal(back.positions.get(comparisonSource(back,shelf,a).selected).query,"gül");
 assert.equal(back.positions.get(comparisonSource(back,shelf,b).selected).query,"gece");
});
