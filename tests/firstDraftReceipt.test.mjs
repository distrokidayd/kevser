// Offline single-target K06/K03 proposal. Never opens a file or a network connection.
import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {firstTranslationExample,checkFirstTranslation} from "../scripts/firstTranslationDraft.mjs";

function example(){
 const site=firstTranslationExample(), ledger=new Map();
 const job={jobId:"is-en-01",leaseId:"l1",active:true,expires:100,reviewVersion:1};
 const issued=new Map(["l1","l2"].map((leaseId,i)=>["ref"+(i+1),{jobId:job.jobId,leaseId,target:"kevser"}]));
 const bytes=Buffer.from("abc");
 const hash=b=>createHash("sha256").update(b).digest("hex");
 const output={target:"kevser",language:"en",sha256:hash(bytes)};
 const notice={...site.request,jobId:job.jobId,leaseId:job.leaseId,status:"draft_ready",
   outputs:[{...output,fileRef:"ref1"}]};
 async function submit(input,inspect=()=>bytes){
   const {jobId,leaseId,status,outputs,...binding}=structuredClone(input);
   const review=job.reviewVersion;
   function verify(){
     checkFirstTranslation(site,binding);
     if(!job.active||job.jobId!==jobId||job.leaseId!==leaseId||job.expires<=0)throw Error("STALE_LEASE");
     if(review!==job.reviewVersion)throw Error("REVIEW_CHANGED");
   }
   verify();
   if(!Array.isArray(outputs)||!outputs[0])throw Error("RESULT_CONFLICT");
   const [out]=outputs;
   if(status!=="draft_ready"||outputs.length!==1||out.target!=="kevser"||out.language!==binding.targetLanguage||
      typeof out.fileRef!=="string"||!out.fileRef.trim())throw Error("RESULT_CONFLICT");
   const ref=issued.get(out.fileRef);
   if(!ref||ref.jobId!==jobId||ref.leaseId!==leaseId||ref.target!==out.target)throw Error("INVALID_FILE_REF");
   const checked=await inspect(out.fileRef);
   if(!checked.length||hash(checked)!==out.sha256)throw Error("INVALID_OUTPUT");
   verify();
   const {publisherId,workId,translationId,draftId,editionId,deliveryApprovalId,kind}=binding;
   const key=JSON.stringify([publisherId,workId,translationId,jobId]);
   const receipt={kind,jobId,draftId,editionId,deliveryApprovalId,status,
     outputs:[{target:out.target,language:out.language,sha256:out.sha256}]};
   const prior=ledger.get(key);
   const snapshot={binding,review,receipt};
   if(prior)assert.deepEqual(snapshot,prior.snapshot,"RESULT_CONFLICT");
   const receiptId=prior?.receiptId??"makbuz-en-"+(ledger.size+1);
   ledger.set(key,{receiptId,snapshot});
   return {receiptId,...structuredClone(receipt),replayed:!!prior};
 }
 return {site,job,notice,submit};
}
test("Yeni ayırma eski referansı aynı özetle bile okumaz",async()=>{
 const {job,notice,submit}=example();
 const first=await submit(notice);
 job.leaseId="l2";
 await assert.rejects(submit(notice),/STALE_LEASE/);
 notice.leaseId="l2";
 for(const fileRef of ["ref1","unknown"]){
   notice.outputs[0].fileRef=fileRef;
   await assert.rejects(submit(notice,()=>assert.fail("Dosya okunmamalı")),/INVALID_FILE_REF/);
 }
 notice.outputs[0].fileRef="ref2";
 assert.deepEqual(await submit(notice),{...first,replayed:true});
});
test("İlk dil için yeni ayırmada aynı makbuz döner",async()=>{
 const {job,notice,submit}=example();
 const one=await submit(notice);
 assert.equal(one.replayed,false);
 assert.ok(!("selectionVersion" in one));
 job.leaseId="l2";
 await assert.rejects(submit(notice),/STALE_LEASE/);
 notice.leaseId="l2"; notice.outputs[0].fileRef="ref2";
 assert.deepEqual(await submit(notice),{...one,replayed:true});
 await assert.rejects(submit({...notice,selectionVersion:1}),/DRAFT_APPROVAL_REQUIRED/);
 await assert.rejects(submit(notice,()=>Buffer.from("changed")),/INVALID_OUTPUT/);
 notice.outputs[0].sha256=createHash("sha256").update("changed").digest("hex");
 await assert.rejects(submit(notice,()=>Buffer.from("changed")),/RESULT_CONFLICT/);
});
test("Denetim sırasında izni kaldırılan ilk taslak için makbuz yok",async()=>{
 const {site,notice,submit}=example();
 await assert.rejects(submit(notice,()=>{site.approval.active=false;return Buffer.from("abc")}),/DRAFT_APPROVAL_REQUIRED/);
});
test("İlk yanıt kaybolursa Studio önceki makbuzu göndermeden aynı teslimi kurtarır",async()=>{
 const {site,job,notice,submit}=example();
 await submit(notice); // Site kaydetti, Studio yanıtı alamadı.
 job.leaseId="l2";
 const output={...notice.outputs[0],fileRef:"ref2"};
 const retry={...notice,leaseId:"l2",outputs:[output]};
 const {target,language,sha256}=output;
 assert.deepEqual(await submit(retry),{
   receiptId:"makbuz-en-1",kind:notice.kind,jobId:notice.jobId,draftId:notice.draftId,
   editionId:notice.editionId,deliveryApprovalId:notice.deliveryApprovalId,
   status:"draft_ready",outputs:[{target,language,sha256}],replayed:true
 });
 site.approval.active=false;
 await assert.rejects(submit(retry),/DRAFT_APPROVAL_REQUIRED/);
});
