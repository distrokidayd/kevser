import test from "node:test";
import assert from "node:assert/strict";
import {example,continuationExample,replyExample,mockReturn,checkExample} from "../scripts/studioExample.mjs";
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

import {firstApprovalExample,previousApproval,renew,translationInbox,sectionLocation,sampleTranslationJobs,verifyLocation} from "../scripts/studioDelivery.mjs";
test("İlk baskı v1, sonraki baskının önceki onayı yayımlanan sürümü izler",()=>{
  assert.deepEqual(firstApprovalExample(),{editionId:"baski-01",selectionVersion:1,publicationId:"deneme-yayin-01",status:"published"});
  const previous={...replyExample(),status:"published",publicationId:"p2"};
  assert.equal(previousApproval(example(3),previous).selectionVersion,2);
  assert.throws(()=>previousApproval(example(3),{...previous,status:"draft"}),/INVALID_PREVIOUS/);
});
test("Yenileme hedefleri değiştirmez, eski ve iptal edilmiş ayırmalar reddedilir",()=>{
  const job={jobId:"j",leaseId:"l2",status:"active",targets:["kevser","kobo"],expiresAt:"2026-12-20T08:15:00Z"};
  const now=Date.parse("2026-12-20T08:05:00Z");
  const req={jobId:"j",leaseId:"l2"};
  assert.deepEqual(renew(job,req,now),{...req,expiresAt:"2026-12-20T08:20:00.000Z"});
  assert.deepEqual(job.targets,["kevser","kobo"]);
  assert.throws(()=>renew(job,{...req,leaseId:"l1"},now),/STALE_LEASE/);
  assert.throws(()=>renew(job,req,Date.parse(job.expiresAt)),/STALE_LEASE/);
  assert.throws(()=>renew({...job,revoked:true},req,now),/STALE_LEASE/);
});
test("Çeviri tekrarında aynı onay döner, değişmiş veya silinmiş kaynakta eski onay dönmez",()=>{
  const save=translationInbox(),source={id:"serh",version:1,language:"tr"};
  const job={jobId:"j",contributionId:"serh",sourceVersion:1,targetLanguage:"en"};
  const result={...job,text:"Two skies"};
  for(let i=0;i<2;i++)assert.deepEqual(save(source,job,result),{status:200,body:{...job,stored:true}});
  assert.equal(save(source,job,{...result,text:"Other"}).code,"RESULT_CONFLICT");
  assert.equal(save(source,job,{...result,targetLanguage:"ja"}).status,400);
  for(const changed of [{version:2},{deleted:true}])
    assert.deepEqual(save({...source,...changed},job,result),{status:409,code:"STALE_SOURCE"});
});
test("Bölüm bağlantısı paket adı değişse de aynı kaynak sürümünü izler",()=>{
  const ref={workId:"eser-01",translationId:"ceviri-tr-01",sourceVersion:1,sectionId:"r12"};
  for(const href of ["EPUB/r12.xhtml#r12","Text/p12.xhtml#r12"]){
    const manifest={...ref,sections:[{sectionId:"r12",href}]};
    assert.equal(sectionLocation(manifest,ref),href);
    assert.throws(()=>sectionLocation(manifest,{...ref,sourceVersion:2}),/STALE_SOURCE/);
  }
});

test("K05 · Bir dilin teslimi diğer dilin işini tamamlamaz",()=>{
 const source={id:"serh",version:1,language:"tr"},save=translationInbox();
 const [en,fr]=sampleTranslationJobs();
 assert.notEqual(en.jobId,fr.jobId);
 assert.equal(save(source,fr,{...fr,jobId:en.jobId,text:"Deux ciels"}).status,400);
 for(const job of [en,fr]){
   const result={...job,text:job===en?"Two skies":"Deux ciels"};
   assert.deepEqual(save(source,job,result),{status:200,body:{...job,stored:true}});
   assert.equal(save({...source,version:2},job,result).code,"STALE_SOURCE");
 }
});
test("K01/K08 · Konum bildirimi yalnız doğru hedef ve paket yoluyla geçer",()=>{
 const notice={workId:"eser-01",translationId:"ceviri-tr-01",sourceVersion:1,sectionId:"r12",target:"kevser",href:"EPUB/r12.xhtml#r12"};
 const manifest={...notice,sections:[{sectionId:"r12",href:notice.href}]};
 assert.equal(verifyLocation(manifest,notice),notice.href);
 assert.throws(()=>verifyLocation(manifest,{...notice,target:"kobo"}),/TARGET_MISMATCH/);
 assert.throws(()=>verifyLocation(manifest,{...notice,href:"Text/p12.xhtml#r12"}),/LOCATION_MISMATCH/);
 assert.throws(()=>verifyLocation(manifest,{...notice,sourceVersion:2}),/STALE_SOURCE/);
});

test("K05 · Geciken iki v1 teslimi yeni v2 işlerini etkilemez",()=>{
 const source={id:"serh",version:2,language:"tr"},save=translationInbox();
 const old=sampleTranslationJobs(),fresh=sampleTranslationJobs(2);
 assert.throws(()=>sampleTranslationJobs(0),/INVALID_VERSION/);
 for(const [i,job] of fresh.entries()){
   const delivery={...job,text:i?"Trois ciels":"Three skies"};
   assert.equal(save(source,job,{...delivery,jobId:old[i].jobId}).code,"INVALID_DELIVERY");
   assert.equal(save(source,job,delivery).status,200);
   assert.equal(save(source,old[i],{...old[i],text:"v1"}).code,"STALE_SOURCE");
   assert.equal(save(source,job,delivery).status,200);
   assert.equal(save(source,job,{...delivery,text:"v2!"}).code,"RESULT_CONFLICT");
 }
});

test("İzinli metin geri çekilir, askıya alınır veya öneri kalkarsa eski paket kullanılamaz",()=>{
 const rows=replyExample().contributions[1].replies.map(({id,root,paragraphs})=>({
   id,root,content:paragraphs[0],status:"active",author_nomination:true
 }));
 assert.equal(run(replyExample(rows)).publish,false);
 for(const patch of [{status:"withdrawn"},{status:"suspended"},{status:null},{deleted:true},{withdrawn:true},{author_nomination:false}]){
   for(const i of [0,1]){
     const changed=structuredClone(rows);
     Object.assign(changed[i],patch);
     assert.throws(()=>replyExample(changed),/STALE_REPLY/);
   }
 }
 assert.throws(()=>replyExample(rows.slice(1)),/MISSING_REPLY_ROOT/);
});

test("Bağımsız devam örneği ilk yanıtın kimliğini, metnini ve sahibini dışarı taşımaz",()=>{
 const job=continuationExample();
 const [root,child]=replyExample().contributions[1].replies;
 const wire=JSON.stringify(job);
 for(const value of [root.id,root.byline,...root.paragraphs])assert.ok(!wire.includes(value));
 assert.deepEqual(job.contributions[1].replies,[{...child,root:null,continuationOnly:true}]);
 assert.equal(run(job).publish,false);
 for(const status of ["withdrawn","suspended"]){
   assert.throws(()=>continuationExample(undefined,{id:"y1",status,author_nomination:false}),/STALE_REPLY/);
 }
 assert.throws(()=>continuationExample(undefined,undefined,null),/REPLY_PERMISSION/);
 const earlier=mockReturn(replyExample());
 assert.throws(()=>checkExample(job,earlier.result,earlier.bytes),/STALE_RESULT/);
 job.contributions[1].replies[0].root=root.id;
 assert.throws(()=>run(job),/SELECTION_MISMATCH/);
});

import {exampleReview} from "../scripts/studioExample.mjs";
test("İlk yanıt geri çekilirse gizli bağı bulunan devam seçimi de durur",()=>{
 for(const type of ["permission.revoked","selection.suspended"]){
   const review=exampleReview();
   const receive=job=>{const {result,bytes}=mockReturn(job);return review.receive(job,result,bytes)};
   const notice=review.invalidate("y1",type);
   assert.deepEqual(notice,{type,affectedSelectionIds:["deneme-002-yanit","deneme-002-devam"]});
   assert.deepEqual(review.invalidate("y1",type),notice);
   for(const job of [replyExample(),continuationExample()])assert.throws(()=>receive(job),/SELECTION_BLOCKED/);
   for(const n of [2,3])assert.equal(receive(example(n)).publish,false);
   assert.throws(()=>review.invalidate("y1","selection.resumed"),/INVALID_EVENT/);
   assert.throws(()=>review.invalidate("unknown",type),/UNKNOWN_SOURCE/);
   assert.throws(()=>receive(continuationExample()),/SELECTION_BLOCKED/);
 }
});
test("Ana katkının geri çekilmesi bütün ilgili seçim sürümlerini kapsar",()=>{
 assert.deepEqual(exampleReview().invalidate("serh","permission.revoked").affectedSelectionIds,
   ["deneme-002","deneme-002-yanit","deneme-002-devam"]);
});

import {selectionImpact} from "../scripts/studioExample.mjs";
test("Kayıtlı seçimde gizli kök yalnız aynı yayınevi, eser ve çeviride eşleşir",()=>{
 const scope={publisherId:"p",workId:"w",translationId:"tr"};
 const row={contribution_id:"main",review_version:"rev",replies:[{id:"child",root:"parent"}]};
 const job={...scope,eventId:"one",reviewVersion:"rev",expectedCount:1,rows:[row]};
 const others=Object.keys(scope).map(field=>({...job,[field]:"other",eventId:field}));
 const check=source=>selectionImpact(scope,[...others,job],source,"permission.revoked");
 for(const source of ["main","child","parent"])assert.deepEqual(check(source),
   {reviewRequired:[],notice:{type:"permission.revoked",affectedSelectionIds:["one"]}});
 assert.equal(check("missing").notice,null);
 assert.throws(()=>selectionImpact({},[job],"main","selection.suspended"),/INVALID_SCOPE/);
 assert.throws(()=>selectionImpact(scope,[job,job],"main","selection.suspended"),/INVALID_SELECTION/);
});
test("Geçmiş eksik kayıtlar yalnız iç incelemeye ayrılır, doğrulanmış boş liste ayrılmaz",()=>{
 const scope={publisherId:"p",workId:"w",translationId:"tr"};
 const row={contribution_id:"main",review_version:"rev",replies:[]};
 const jobs=[[row],[],[{...row,replies:null}],[{...row,review_version:"old"}],[{...row,replies:[{id:"child"}]}]]
   .map((rows,i)=>({...scope,rows,expectedCount:1,eventId:"s"+i,reviewVersion:"rev"}));
 const impact=selectionImpact(scope,jobs,"parent","selection.suspended");
 assert.deepEqual(impact,{reviewRequired:["s1","s2","s3","s4"],notice:null});
 assert.deepEqual(selectionImpact(scope,jobs,"main","selection.suspended").notice.affectedSelectionIds,["s0","s2","s3","s4"]);
});

import {checkReselection,selectionCheckpoint} from "../scripts/studioExample.mjs";
test("Studio ilk paketi almadan gelen askıda site kendi geçmişi ve yeni onayıyla sınar",()=>{
 const history=[example(2),replyExample(),continuationExample(),example(3)];
 const notice={type:"selection.suspended",eventId:"aski-002",publisherId:"yayin-01",workId:"eser-01",
   translationId:"ceviri-tr-01",affectedSelectionIds:["deneme-002-yanit","deneme-002-devam"]};
 const next=continuationExample();
 next.eventId="deneme-002-yeni";
 next.selectionVersion=4;
 next.approval.id="onay-02-yeni";
 const clearance={checkpoint:selectionCheckpoint(history,notice),restored:true,suspensionId:notice.eventId,approvedSelection:structuredClone(next)};
 const run=(patch={},decision=clearance)=>checkReselection(history,notice,decision,{...next,...patch});
 assert.deepEqual(run(),{eventId:next.eventId,selectionVersion:4,publish:false});
 assert.throws(()=>run({eventId:history[1].eventId}),/STALE_EVENT/);
 for(const selectionVersion of [1,2,3,4.5])assert.throws(()=>run({selectionVersion}),/STALE_VERSION/);
 assert.throws(()=>run({approval:history[0].approval}),/NEW_APPROVAL_REQUIRED/);
 assert.throws(()=>run({contributions:[]}),/NEW_APPROVAL_REQUIRED/);
 assert.throws(()=>run({},{...clearance,restored:false}),/NEW_APPROVAL_REQUIRED/);
 assert.throws(()=>run({},{...clearance,suspensionId:"another"}),/NEW_APPROVAL_REQUIRED/);
 assert.throws(()=>run({translationId:"other"}),/INVALID_SCOPE/);
 assert.throws(()=>checkReselection(history.slice(2),notice,clearance,next),/REVIEW_REQUIRED/);
 assert.throws(()=>checkReselection(history,{...notice,type:"permission.revoked"},clearance,next),/PERMISSION_REVOKED/);
});

import {selectionNotice} from "../scripts/studioExample.mjs";
test("Askı ve izin iptali için yalnız kararlaştırılan alanlar çıkar",()=>{
 const scope={publisherId:"p",workId:"w",translationId:"tr"};
 const manifest={...scope,eventId:"s",expectedCount:1,reviewVersion:"r",
   rows:[{contribution_id:"main",review_version:"r",replies:[{id:"child",root:"private"}]}]};
 for(const type of ["permission.revoked","selection.suspended"]){
   const notice=selectionNotice({...scope,private:"hidden"},[manifest],"private",type,"e");
   assert.deepEqual(notice,{...scope,eventId:"e",type,affectedSelectionIds:["s"],
     ...(type==="permission.revoked"?{contributionId:"private"}:{})});
   assert.throws(()=>selectionNotice(scope,[{...manifest,rows:[]}],"private",type,"e"),/REVIEW_REQUIRED/);
 }
});

test("Site onayındaki geçmişte kayıp, çakışma ve sonradan verilmiş seçim ayırt edilir",()=>{
 const first=example(2),last=continuationExample();
 const history=[first,replyExample(),last];
 const {publisherId,workId,translationId}=first;
 const notice={publisherId,workId,translationId,eventId:"askı",type:"selection.suspended",affectedSelectionIds:[first.eventId]};
 const next={...last,eventId:"new",selectionVersion:4,approval:{...last.approval,id:"approved"}};
 const clearance={checkpoint:selectionCheckpoint(history,notice),restored:true,suspensionId:notice.eventId,approvedSelection:structuredClone(next)};
 const run=rows=>checkReselection(rows,notice,clearance,next);
 assert.equal(run([last,first,history[1],{...first,workId:"another"}]).publish,false);
 for(const rows of [[first,last],history.slice(0,2),[...history,next],
   [first,history[1],{...last,approval:{id:"changed"}}]]){
   assert.throws(()=>run(rows),/REVIEW_REQUIRED/);
 }
 for(const patch of [{eventId:first.eventId},{approval:first.approval},{selectionVersion:1},{editionId:""},{selectionVersion:0}]){
   assert.throws(()=>selectionCheckpoint([first,{...last,...patch}],notice),/REVIEW_REQUIRED/);
 }
 assert.equal(JSON.stringify(clearance.checkpoint).includes("paragraphs"),false);
});

import {claimable,checkDelivery,leaseFailure} from "../scripts/studioDelivery.mjs";
test("Eksik geçmiş iç incelemede kalır, ayrılmış iş incelemeye girerse iki hedef de durur",async()=>{
 const now=Date.parse("2026-12-25T22:00:00Z");
 const base={jobId:"j",selectionId:"deneme-002-yeni",leaseId:"l",targets:["kevser","kobo"],status:"queued",
   expiresAt:"2026-12-25T22:05:00Z"};
 const held={...base,reviewRequired:true};
 assert.deepEqual(claimable([held,{...base,heldTargets:["kobo"]},base]),[base]);
 const err=e=>{assert.deepEqual(leaseFailure(e),{status:409,body:{code:"SELECTION_BLOCKED"}});return true};
 const job={...held,status:"active"};
 assert.throws(()=>renew(job,base,now),err);
 assert.equal(job.expiresAt,base.expiresAt);
 assert.throws(()=>renew(job,{...base,leaseId:"old"},now),/STALE_LEASE/);
 const run=fn=>checkDelivery(()=>job,base,fn,()=>now);
 await assert.rejects(run(()=>assert.fail()),err);
 job.reviewRequired=false;
 await assert.rejects(run(()=>{job.heldTargets=["kobo"]}),err);
 job.heldTargets=[];
 await assert.rejects(run(()=>{job.reviewRequired=true}),err);
 job.reviewRequired=false;
 assert.deepEqual(await run(()=>{}),{status:"draft_ready",publish:false});
});

import {receiptInbox} from "../scripts/studioDelivery.mjs";
import {createHash} from "node:crypto";
test("K03 · Kayıp makbuz yeni ayırmada aynı teslimi doğrular, hedef ve özeti değişemez",async()=>{
 const inbox=receiptInbox(),clock=()=>Date.parse("2026-12-25T23:00:00Z");
 const job={publisherId:"yayin-01",workId:"eser-01",translationId:"ceviri-tr-01",jobId:"is-004",
   selectionId:"deneme-002-yeni",editionId:"baski-02",selectionVersion:4,approvalId:"onay-02-yeni",
   language:"tr",leaseId:"l1",status:"active",expiresAt:"2026-12-25T23:15:00Z",targets:["kevser","kobo"]};
 const bytes={kevser:Buffer.from("abc"),kobo:Buffer.from("hello")};
 const make=()=>({jobId:job.jobId,eventId:job.selectionId,editionId:job.editionId,selectionVersion:4,
   leaseId:job.leaseId,status:"draft_ready",outputs:job.targets.map(target=>({target,language:"tr",
   fileRef:job.leaseId+"-"+target,sha256:createHash("sha256").update(bytes[target]).digest("hex")}))});
 const send=(input,inspect=(_,target)=>bytes[target])=>inbox(()=>job,input,inspect,clock);
 const first=make();
 const [one,two]=await Promise.all([send(first),send(first)]);
 assert.equal(one.status,200);
 assert.equal(one.body.receiptId,"makbuz-001");
 assert.equal(one.body.replayed,false);
 assert.deepEqual(two.body,{...one.body,replayed:true});
 job.leaseId="l2";
 assert.equal((await send(first)).body.code,"STALE_LEASE");
 const again=make();
 again.outputs.reverse();
 assert.deepEqual(await send(again),two);
 assert.equal((await send(again,()=>Buffer.from("wrong"))).body.code,"INVALID_OUTPUT");
 for(const patch of [{eventId:"different"},{editionId:"different"},{selectionVersion:3},
   {outputs:again.outputs.slice(1)},{outputs:[again.outputs[0],again.outputs[0]]}])
   assert.equal((await send({...again,...patch})).body.code,"RESULT_CONFLICT");
 job.approvalId="other";
 assert.equal((await send(again)).body.code,"RESULT_CONFLICT");
 job.approvalId="onay-02-yeni";
 bytes.kobo=Buffer.from("changed");
 assert.equal((await send(make())).body.code,"RESULT_CONFLICT");
 assert.equal((await send(make(),(_,target)=>{job.reviewRequired=true;return bytes[target]})).body.code,"SELECTION_BLOCKED");
});

import {sqliteLedger} from "../scripts/studioDelivery.mjs";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
test("K03 · Yeniden açılan yerel makbuz defteri ayırmayı değil iş ve eser kapsamını izler",async t=>{
 const {DatabaseSync}=await import("node:sqlite");
 const dir=mkdtempSync(join(tmpdir(),"kevser-fixture-"));
 const file=join(dir,"receipts.sqlite");
 let db;
 t.after(()=>{db?.close();rmSync(dir,{recursive:true,force:true})});
 const open=()=>{
   db?.close();
   db=new DatabaseSync(file);
   return receiptInbox(sqliteLedger(db));
 };
 const job={publisherId:"p",workId:"w",translationId:"tr",jobId:"test",selectionId:"s",editionId:"e",
   selectionVersion:4,reviewVersion:"internal-v1",language:"tr",approvalId:"a",status:"active",leaseId:"l1",
   expiresAt:"2026-12-26T00:15:00Z",targets:["kevser","kobo"]};
 let send=open();
 const run=(scope={},text="fixture")=>{
   const bytes=Buffer.from(text);
   const input={eventId:"s",editionId:"e",selectionVersion:4,status:"draft_ready",jobId:job.jobId,leaseId:job.leaseId,
     outputs:job.targets.map(target=>({target,language:"tr",fileRef:target+"-local",sha256:createHash("sha256").update(bytes).digest("hex")}))};
   return send(()=>({...job,...scope}),input,()=>bytes,()=>Date.parse("2026-12-26T00:05:00Z"));
 };
 const first=await run();
 assert.equal(first.status,200);
 send=open();
 job.leaseId="l2";
 assert.equal((await run({},"other")).body.code,"RESULT_CONFLICT");
 assert.deepEqual((await run()).body,{...first.body,replayed:true});
 assert.equal("reviewVersion" in first.body,false);
 for(const reviewVersion of ["internal-v2",undefined]){
   assert.deepEqual(await run({reviewVersion}),{status:409,body:{code:"RESULT_CONFLICT"}});
 }
 const receipts=new Set([first.body.receiptId]);
 for(const field of ["publisherId","workId","translationId"]){
   const result=await run({[field]:"other"});
   assert.equal(result.body.replayed,false);
   receipts.add(result.body.receiptId);
 }
 assert.equal(receipts.size,4);
 send=open();
 assert.equal(db.prepare("SELECT count(*) AS n FROM fixture_receipts").get().n,4);
 assert.equal((await run({heldTargets:["kobo"]})).body.code,"SELECTION_BLOCKED");
 assert.deepEqual((await run()).body,{...first.body,replayed:true});
});

import {matchesArchivedSelection} from "../scripts/studioExample.mjs";
test("Baskı denetimi satır sırasından bağımsızdır, seçilen yanıt sırasını ve kök bağını korur",()=>{
 const replies=[{id:"one",root:"omitted"},{id:"two",root:null}];
 const review={version:"v1",selected:[
   {id:"a",score:280,recommendedReplies:replies},
   {id:"b",score:200,recommendedReplies:[]}
 ]};
 const a={contribution_id:"a",score:280,review_version:"v1",replies};
 const b={contribution_id:"b",score:200,review_version:"v1",replies:[]};
 assert.equal(matchesArchivedSelection(review,[b,a]),true);
 for(const patch of [{score:300},{review_version:"old"},{contribution_id:"b"},{replies:null},
   {replies:[...replies].reverse()},{replies:[{id:"one",root:null},replies[1]]}]){
   assert.equal(matchesArchivedSelection(review,[{...a,...patch},b]),false);
 }
 assert.equal(matchesArchivedSelection(review,[a]),false);
});

import {archivedJob} from "../scripts/studioDelivery.mjs";
test("Arşiv uyuşmazlığı ayırmayı, uzatmayı ve teslimi durdurur, eski makbuz da açılmaz",async()=>{
 const sample=continuationExample(),{result,bytes}=mockReturn(sample);
 const binding={publisherId:sample.publisherId,workId:sample.workId,translationId:sample.translationId,
   editionId:sample.editionId,selectionId:sample.eventId,approvalId:sample.approval.id,
   selectionVersion:sample.selectionVersion,reviewVersion:"review-v3"};
 const job={...binding,language:sample.language,jobId:"job-3",leaseId:"lease-3",status:"active",targets:["kevser"],expiresAt:"2026-12-26T06:45:00Z"};
 const clock=()=>Date.parse("2026-12-26T06:30:00Z");
 const selected=sample.contributions.map((c,i)=>({id:c.id,score:300-i,
   recommendedReplies:(c.replies||[]).map(r=>({id:r.id,root:"internal-root"}))}));
 const rows=selected.map(item=>({contribution_id:item.id,score:item.score,
   review_version:binding.reviewVersion,replies:structuredClone(item.recommendedReplies)}));
 const archive={...binding,review:{version:binding.reviewVersion,selected},rows};
 const read=()=>archivedJob(job,archive);
 const inbox=receiptInbox(),request={...result,jobId:job.jobId,leaseId:job.leaseId};
 const send=inspect=>inbox(read,request,inspect,clock);
 const refused={status:409,body:{code:"SELECTION_BLOCKED"}};
 for(const patch of [null,{...archive,rows:[]},{...archive,translationId:"other"},{...archive,selectionVersion:4}]){
   assert.deepEqual(claimable([archivedJob({...job,status:"queued"},patch)]),[]);
   assert.throws(()=>renew(archivedJob(job,patch),request,clock()),/SELECTION_BLOCKED/);
 }
 assert.equal(archivedJob({...job,reviewRequired:true},archive).reviewRequired,true);
 const reply=rows.find(row=>row.replies.length).replies[0];
 assert.deepEqual(await send(()=>{reply.root=null;return bytes}),refused);
 assert.deepEqual(await send(()=>assert.fail("İnceleme sırasında dosya okunamaz")),refused);
 reply.root="internal-root";
 const changeVersion=v=>{
   job.reviewVersion=archive.reviewVersion=archive.review.version=v;
   for(const row of rows)row.review_version=v;
 };
 assert.deepEqual(await send(()=>{changeVersion("replacement");return bytes}),refused);
 changeVersion(binding.reviewVersion);
 const accepted=await send(()=>bytes);
 assert.equal(accepted.status,200);
 assert.equal(accepted.body.replayed,false);
 assert.equal(JSON.stringify(accepted).includes("internal-root"),false);
 assert.equal("reviewVersion" in accepted.body,false);
 changeVersion("replacement");
 assert.deepEqual(await send(()=>bytes),{status:409,body:{code:"RESULT_CONFLICT"}});
 changeVersion(binding.reviewVersion);
 assert.deepEqual((await send(()=>bytes)).body,{...accepted.body,replayed:true});
 rows[0].score++;
 assert.deepEqual(await send(()=>bytes),refused);
});

import {replyTranslationFixture} from "../scripts/studioDelivery.mjs";
import {withReplyReadings,replyReading} from "../app/lib/readingLanguage.mjs";
test("Aynı metinli yanıt ve devam ayrı çevrilir, eski veya başka diziye ait sonuç kabul edilmez",async()=>{
 const names={tr:"Türkçe",en:"English",fa:"فارسی"};
 const sources=new Map();
 const cache=replyTranslationFixture(names,id=>sources.get(id));
 const replies=[];
 for(const [replyId,rootReplyId,text] of [["r1",null,"Rose"],["r2","r1","Smile!"]]){
   const ref={contributionId:"c",replyId,rootReplyId,sourceVersion:1};
   const source={...ref,language:"tr",content:"Gül",status:"active"};
   sources.set(replyId,source);
   const job={...ref,jobId:`deneme-${replyId}-v1-en`,targetLanguage:"en",sourceLanguage:"Türkçe",original:"Gül"};
   const result={...ref,jobId:job.jobId,targetLanguage:"English",text};
   for(const patch of [{sourceVersion:2},{content:"Gün"},{status:"suspended"},{withdrawn:true},{media:"audio"}])
     assert.equal(cache.accept({...source,...patch},job,result).code,"STALE_SOURCE");
   for(const patch of [{rootReplyId:"wrong"},{targetLanguage:"fa"},{replyId:"other"}])
     assert.equal(cache.accept(source,job,{...result,...patch}).code,"INVALID_DELIVERY");
   const receipt={status:200,stored:true,...ref,jobId:job.jobId,targetLanguage:"en"};
   assert.deepEqual(cache.accept(source,job,result),receipt);
   assert.deepEqual(cache.accept(source,job,{...result,targetLanguage:"EN"}),receipt);
   assert.equal(cache.accept(source,job,{...result,text:"Changed"}).code,"RESULT_CONFLICT");
   replies.push({id:replyId,root_reply_id:rootReplyId,status:"active",language:"Türkçe",content:"Gül"});
 }
 const [thread]=await withReplyReadings([{contribution_id:"c",discussion_replies:replies}],"English",names,cache.read);
 assert.deepEqual(thread.discussion_replies.map(r=>replyReading(r,"c","EN",names).text),["Rose","Smile!"]);
 sources.get("r2").sourceVersion++;
 assert.deepEqual(cache.read(["r1","r2"],"en",["en"]).map(r=>r.reply_id),["r1"]);
});

import {samplePublisherPlan,checkPublisherPlan} from "../scripts/studioDelivery.mjs";
test("K06 izin kümesi sırasız, onaylı dil planı sıralıdır",()=>{
 const data=samplePublisherPlan();
 assert.equal(checkPublisherPlan(data),true);
 data.request.targetLanguages.reverse();
 assert.throws(()=>checkPublisherPlan(data),/PLAN_APPROVAL_REQUIRED/);
 data.approval.targetLanguages.reverse();
 data.request.approvalId=data.approval.approvalId="plan-02";
 assert.equal(checkPublisherPlan(data),true);
 for(const languages of [[],["en","en"],["de"],["fr",null]]){
   data.request.targetLanguages=languages;
   assert.throws(()=>checkPublisherPlan(data),/LANGUAGE_NOT_ALLOWED/);
 }
});
test("K06 güncel kaynak, yetki ve onay aynı yayınevine ve sürüme bağlıdır",()=>{
 for(const [field,change,reason] of [
   ["source",{sourceVersion:2},/STALE_SOURCE/],
   ["request",{translationId:"other"},/STALE_SOURCE/],
   ["permit",{publisherId:"other"},/PERMIT_REQUIRED/],
   ["permit",{active:false},/PERMIT_REQUIRED/],
   ["permit",{allowedLanguages:["fr"]},/LANGUAGE_NOT_ALLOWED/],
   ["approval",{active:false},/PLAN_APPROVAL_REQUIRED/],
   ["approval",{permitId:"old"},/PLAN_APPROVAL_REQUIRED/],
   ["approval",{workId:"other"},/PLAN_APPROVAL_REQUIRED/]
 ]){
   const data=samplePublisherPlan();
   Object.assign(data[field],change);
   assert.throws(()=>checkPublisherPlan(data),reason);
 }
});

import {sampleDecisionHistory} from "../scripts/studioDelivery.mjs";
test("K06 aynı diller tekrar onaylansa bile eski izin ve onay geri dönmez",()=>{
 const history=sampleDecisionHistory(),first=history.request();
 assert.ok(history.check(first));
 assert.ok(history.check(first));
 history.revokeApproval();
 assert.throws(()=>history.check(first),/PLAN_APPROVAL_REQUIRED/);
 const second=history.approve(["en","fr"]);
 assert.deepEqual(second,{...first,approvalId:"plan-02"});
 assert.throws(()=>history.check(first),/PLAN_APPROVAL_REQUIRED/);
 assert.ok(history.check(second));
 history.revokePermit();
 assert.throws(()=>history.approve(["en","fr"]),/PERMIT_REQUIRED/);
 history.grantPermit();
 assert.throws(()=>history.check(second),/PERMIT_REQUIRED/);
 assert.throws(()=>history.check({...second,permitId:"izin-02"}),/PLAN_APPROVAL_REQUIRED/);
 const third=history.approve(["en","fr"]);
 assert.deepEqual(third,{...first,permitId:"izin-02",approvalId:"plan-03"});
 assert.ok(history.check(third));
 assert.throws(()=>history.check(first),/PERMIT_REQUIRED/);
 assert.throws(()=>history.check({...third,approvalId:second.approvalId}),/PLAN_APPROVAL_REQUIRED/);
 history.revokeApproval();
 assert.throws(()=>history.check(third),/PLAN_APPROVAL_REQUIRED/);
});

import {samplePages} from "../app/lib/studioSample.mjs";
test("Stüdyo ikinci baskının sırasını korur ve üçüncü baskının yalnız yeni katkısını ayırır",()=>{
 const previous=samplePages(2),next=samplePages(3);
 assert.deepEqual(previous.map(r=>r.section),["Bütün kitap","12. rubai","11–13. rubai"]);
 assert.deepEqual(next.filter(r=>!r.added).map(r=>r.id),previous.map(r=>r.id));
 for(const n of [2,3])assert.deepEqual(samplePages(n).filter(r=>r.added).map(r=>r.id),example(n).contributions.map(r=>r.id));
 assert.throws(()=>samplePages(4),/UNKNOWN_EDITION/);
});

import {sampleReplyView} from "../app/lib/studioSampleReplies.mjs";
test("Örnek incelemeye yalnız izinli yanıtların okura açık alanları gelir",()=>{
 const view=sampleReplyView();
 assert.deepEqual(view,{parent:"serh",entries:[
   {byline:"Okur A",paragraphs:["Gök, su durulunca yeniden görünür."],continued:false},
   {byline:"Okur B",paragraphs:["Ben de son dizeyi böyle okudum."],continued:true}
 ]});
 for(const n of [2,3])assert.equal(samplePages(n).filter(row=>row.id===view.parent).length,1);
});

test("Yalnız devam örneğinin sayfa verisi ilk yanıtı ve ilk yazarın adını içermez",()=>{
 const single=sampleReplyView("devam");
 assert.deepEqual(single,{parent:"serh",entries:[
   {byline:"Okur B",paragraphs:["Ben de son dizeyi böyle okudum."],continued:false,standalone:true}
 ]});
 assert.throws(()=>sampleReplyView("other"),/UNKNOWN_SAMPLE/);
 assert.deepEqual(sampleReplyView("dizi"),sampleReplyView());
});
