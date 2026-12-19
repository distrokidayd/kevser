import test from "node:test";
import assert from "node:assert/strict";
import {planKey,readPlan,savePlan,deadline} from "../app/lib/studioPlan.mjs";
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
