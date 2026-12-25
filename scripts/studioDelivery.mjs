import {createHash} from "node:crypto";
// Offline only. Site-owned fixtures stand in for locked records, never remote input.
import {isDeepStrictEqual} from "node:util";
import {example} from "./studioExample.mjs";

export function previousApproval(selection,previous){
  if(!previous||previous.status!=="published"||!previous.publicationId||
     previous.editionId!==selection.previousEditionId||
     previous.editionNumber!==selection.editionNumber-1||
     !Number.isSafeInteger(previous.selectionVersion)||previous.selectionVersion<1||
     ["workId","translationId","publisherId"].some(key=>!selection[key]||selection[key]!==previous[key]))
    throw Error("INVALID_PREVIOUS_EDITION");
  const {editionId,selectionVersion,publicationId,status}=previous;
  return {editionId,selectionVersion,publicationId,status};
}
export function firstApprovalExample(){
  const second=example(2);
  return previousApproval(second,{publisherId:second.publisherId,workId:second.workId,
    translationId:second.translationId,editionNumber:1,editionId:second.previousEditionId,
    publicationId:"deneme-yayin-01",selectionVersion:1,status:"published"});
}

// REVIEW_REQUIRED is an internal hold. Never send its reason or source records.
function blocked(job){
  return job.reviewRequired===true||job.status==="review"||job.status==="suspended"||
    job.targets?.some(target=>job.heldTargets?.includes(target));
}
export function claimable(jobs){
  return jobs.filter(job=>job.status==="queued"&&!job.revoked&&!blocked(job));
}
function verifyLease(job,request,now){
  if(job.revoked||!job.jobId||!job.leaseId||
     request.jobId!==job.jobId||request.leaseId!==job.leaseId||
     !Number.isFinite(now)||!(Date.parse(job.expiresAt)>now))throw Error("STALE_LEASE");
  if(blocked(job))throw Error("SELECTION_BLOCKED");
  if(job.status!=="active")throw Error("STALE_LEASE");
}
export function renew(job,request,now){
  verifyLease(job,request,now);
  job.expiresAt=new Date(Math.max(Date.parse(job.expiresAt),now+15*60000)).toISOString();
  return {jobId:job.jobId,leaseId:job.leaseId,expiresAt:job.expiresAt};
}

export function translationInbox(){
  const stored=new Map();
  return (source,job,delivery)=>{
    if(!source||source.deleted||source.id!==job.contributionId||source.version!==job.sourceVersion)
      return {status:409,code:"STALE_SOURCE"};
    const {jobId,contributionId,sourceVersion,targetLanguage,text}=delivery;
    if(!jobId||jobId!==job.jobId||contributionId!==job.contributionId||
       sourceVersion!==job.sourceVersion||!targetLanguage||targetLanguage!==job.targetLanguage||
       targetLanguage===source.language||typeof text!=="string"||!text.trim())
      return {status:400,code:"INVALID_DELIVERY"};
    const key=JSON.stringify([contributionId,sourceVersion,targetLanguage]);
    const row={jobId,contributionId,sourceVersion,targetLanguage};
    if(stored.has(key)&&!isDeepStrictEqual(stored.get(key),{...row,text}))
      return {status:409,code:"RESULT_CONFLICT"};
    stored.set(key,{...row,text});
    return {status:200,body:{...row,stored:true}};
  };
}

export function sectionLocation(manifest,ref){
  if(["workId","translationId","sourceVersion"].some(k=>!ref[k]||ref[k]!==manifest[k]))
    throw Error("STALE_SOURCE");
  const rows=manifest.sections.filter(row=>row.sectionId===ref.sectionId);
  if(rows.length!==1||!rows[0].href)throw Error("INVALID_SECTION");
  return rows[0].href;
}

// Local test jobs only. No delivery, storage or network access.
export function sampleTranslationJobs(sourceVersion=1){
  if(!Number.isSafeInteger(sourceVersion)||sourceVersion<1)throw Error("INVALID_VERSION");
  return ["en","fr"].map(targetLanguage=>({
    jobId:"deneme-serh-v"+sourceVersion+"-"+targetLanguage,contributionId:"serh",sourceVersion,targetLanguage
  }));
}

export function verifyLocation(manifest,notice){
  if(!manifest.target||manifest.target!==notice?.target)throw Error("TARGET_MISMATCH");
  const href=sectionLocation(manifest,notice);
  if(href!==notice.href)throw Error("LOCATION_MISMATCH");
  return href;
}

export async function checkDelivery(readJob,request,inspect,clock){
  const before=readJob();
  verifyLease(before,request,clock());
  const targets=[...before.targets];
  const selection=before.selectionId;
  if(!selection||!targets.length||!isDeepStrictEqual(request.targets,targets)||
     request.selectionId!==selection)throw Error("INVALID_DELIVERY");
  await inspect();
  const after=readJob();
  verifyLease(after,request,clock());
  if(after.selectionId!==selection||!isDeepStrictEqual(after.targets,targets))throw Error("SELECTION_BLOCKED");
  return {status:"draft_ready",publish:false};
}
export function leaseFailure(error){
  if(!["STALE_LEASE","SELECTION_BLOCKED"].includes(error?.message))throw error;
  return {status:409,body:{code:error.message}};
}

// Synthetic receipts. The inspector resolves fileRef locally and returns checked bytes.
// No transport, persistent records or publication in this example.
export function receiptInbox(){
 const accepted=new Map();
 return async function deliver(readJob,input,inspect,clock){
   const request=structuredClone(input),job=structuredClone(readJob());
   const conflict=()=>({status:409,body:{code:"RESULT_CONFLICT"}});
   try{
     verifyLease(job,request,clock());
     const {publisherId,workId,translationId,editionId,selectionVersion,language,approvalId,selectionId:eventId,jobId}=job;
     if(![publisherId,workId,translationId,editionId,language,approvalId,eventId].every(v=>typeof v==="string"&&v.trim())||
        !Number.isSafeInteger(selectionVersion)||selectionVersion<1||request.status!=="draft_ready"||
        request.eventId!==eventId||request.editionId!==editionId||request.selectionVersion!==selectionVersion||
        !Array.isArray(request.outputs)||!Array.isArray(job.targets)||!job.targets.length||
        new Set(job.targets).size!==job.targets.length||request.outputs.length!==job.targets.length)return conflict();
     const outputs=[];
     for(const target of [...job.targets].sort()){
       const matches=request.outputs.filter(r=>r?.target===target);
       if(matches.length!==1)return conflict();
       const out=matches[0];
       if(out.language!==language||typeof out.fileRef!=="string"||!out.fileRef.trim()||
          typeof out.sha256!=="string"||!/^[a-f0-9]{64}$/.test(out.sha256))return conflict();
       const bytes=await inspect(out.fileRef,target);
       if(!(bytes instanceof Uint8Array)||!bytes.length||createHash("sha256").update(bytes).digest("hex")!==out.sha256)
         return {status:400,body:{code:"INVALID_OUTPUT"}};
       outputs.push({target,language,sha256:out.sha256});
     }
     const current=readJob();
     verifyLease(current,request,clock());
     if(!["publisherId","workId","translationId","editionId","selectionVersion","language","approvalId","selectionId","targets"]
       .every(k=>isDeepStrictEqual(current[k],job[k])))throw Error("SELECTION_BLOCKED");
     const key=JSON.stringify([publisherId,workId,translationId,jobId]);
     const receipt={jobId,eventId,editionId,selectionVersion,approvalId,status:"draft_ready",outputs};
     const previous=accepted.get(key);
     if(previous&&!isDeepStrictEqual(previous.receipt,receipt))return conflict();
     if(!previous)accepted.set(key,{receiptId:"makbuz-"+String(accepted.size+1).padStart(3,"0"),receipt});
     return {status:200,body:{receiptId:accepted.get(key).receiptId,...structuredClone(receipt),replayed:!!previous}};
   }catch(error){return leaseFailure(error)}
 };
}
