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

export function renew(job,request,now){
  if(job.revoked||job.status!=="active"||!job.jobId||!job.leaseId||
     request.jobId!==job.jobId||request.leaseId!==job.leaseId||
     !Number.isFinite(now)||!(Date.parse(job.expiresAt)>now))throw Error("STALE_LEASE");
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
