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
 const publisher={account:"a",ownerLink:"https://example.invalid/desk"};
 const signed={userId:"a",isLoaded:true};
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
