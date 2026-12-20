import test from "node:test";
import assert from "node:assert/strict";
import {example,replyExample,mockReturn,checkExample} from "../scripts/studioExample.mjs";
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

test("Yanıtlı çevrimdışı taslak yalnız izinli diziyi ana katkının altında tutar",()=>{
 const job=replyExample(),rows=job.contributions[1].replies;
 assert.deepEqual(rows.map(r=>[r.id,r.root]),[["y1",null],["y2","y1"]]);
 assert.equal(JSON.stringify(job).includes("y3"),false);
 assert.equal(run(job).publish,false);
 assert.equal(example(2).contributions[1].replies,undefined);
 const plain=mockReturn(example(2));
 assert.throws(()=>checkExample(job,plain.result,plain.bytes),/STALE_RESULT/);
 assert.throws(()=>replyExample(undefined,[{id:"y2",permission:"test-only",byline:"Okur B"}]),/MISSING_REPLY_ROOT/);
 assert.throws(()=>replyExample(undefined,[{id:"y1",permission:"publish",byline:"Okur A"}]),/REPLY_PERMISSION/);
 assert.throws(()=>run(replyExample(undefined,[])),/SELECTION_MISMATCH/);
 rows.reverse();
 assert.throws(()=>run(job),/SELECTION_MISMATCH/);
});
