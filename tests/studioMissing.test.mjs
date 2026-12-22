import test from "node:test";
import assert from "node:assert/strict";
import {readPlan,savePlan} from "../app/lib/studioPlan.mjs";
const plan={id:"246-en-b",start:100,extended:true},other={id:"1497",start:200,extended:false};
const shelf=[{id:"1497"}],restored=[...shelf,{id:"246",language:"en",editionId:"246-en-b"}];
function mock(){
 let value=JSON.stringify(plan);
 return {getItem:()=>value,setItem:(_,v)=>{value=v},removeItem:()=>{value=null}};
}
test("Missing edition preserves the original deadline and resumes on return",()=>{
 const db=mock();
 assert.deepEqual(readPlan(db,"k",[],true),plan);
 assert.throws(()=>savePlan(db,"k",plan,other,shelf));
 assert.throws(()=>savePlan(db,"k",plan,plan,shelf,true));
 assert.deepEqual(readPlan(db,"k",restored),plan);
});
test("Explicit replacement still checks the current plan and valid target",()=>{
 const db=mock();
 savePlan(db,"k",plan,other,shelf,true);
 assert.throws(()=>savePlan(db,"k",plan,null,shelf,true));
 assert.deepEqual(readPlan(db,"k",shelf),other);
 db.setItem("k",JSON.stringify({...plan,id:"bad-key"}));
 assert.throws(()=>readPlan(db,"k",shelf,true));
});

test("Finishing an unavailable plan removes only that plan, even with an empty shelf",()=>{
 const data=new Map([["k",JSON.stringify(plan)],["draft","epub"],["another",JSON.stringify(other)]]);
 const db={getItem:k=>data.get(k)??null,removeItem:k=>data.delete(k)};
 assert.throws(()=>savePlan(db,"k",plan,null,[]));
 savePlan(db,"k",plan,null,[],true);
 assert.equal(readPlan(db,"k",[],true),null);
 assert.equal(data.get("draft"),"epub");
 assert.deepEqual(readPlan(db,"another",shelf),other);
 data.set("k",JSON.stringify({...plan,start:200}));
 assert.throws(()=>savePlan(db,"k",plan,null,[],true));
 assert.equal(readPlan(db,"k",[],true).start,200);
});
