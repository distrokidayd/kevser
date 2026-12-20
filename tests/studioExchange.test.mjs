import test from "node:test";
import assert from "node:assert/strict";
import {example,mockReturn,checkExample} from "../scripts/studioExample.mjs";
function run(job){
 const {result,bytes}=mockReturn(job);
 return checkExample(job,result,bytes);
}
test("Suda Kalan Gök preserves the Studio example order and sends only additions",()=>{
 const second=example(2),third=example(3);
 assert.deepEqual(run(second).ids,["genel","serh","aralik"]);
 assert.deepEqual(second.contributions.map(x=>x.target),["book",["r12","r12"],["r11","r13"]]);
 assert.equal(third.previousEditionId,second.editionId);
 assert.deepEqual(run(third).ids,["avuc"]);
 assert.deepEqual(run(second),run(example(2)));
 assert.equal(run(third).publish,false);
});
test("Reject unauthorized, reordered, invalid or mismatched fixture results",()=>{
 for(const change of [j=>j.publisherId="other",j=>j.approval.publish=true,j=>j.contributions.reverse(),
 j=>j.contributions[1].target[0]="r99",j=>j.contributions[0].permission=null,j=>j.previousEditionId="wrong"]){
   const job=example(2);change(job);assert.throws(()=>run(job));
 }
 const job=example(2),{result,bytes}=mockReturn(job);
 assert.throws(()=>checkExample(job,result,Buffer.from("changed")),/DIGEST/);
 assert.throws(()=>checkExample(example(3),result,bytes),/STALE/);
 result.outputs[0].report.epubcheck="pass";
 assert.throws(()=>checkExample(job,result,bytes),/OUTPUT/);
});
