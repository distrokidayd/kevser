import {createHash} from "node:crypto";
// Offline only. Site-owned fixtures stand in for locked records, never remote input.
import {isDeepStrictEqual} from "node:util";
import {languageCode} from "../app/lib/readingLanguage.mjs";
import {example,matchesArchivedSelection} from "./studioExample.mjs";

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

// Read only local site records. Rebuild this view on every lease and receipt check.
// A matching archive never clears an existing hold or grants permission to publish.
export function archivedJob(job,archive){
  const fields=["publisherId","workId","translationId","editionId","selectionId","approvalId","reviewVersion"];
  const matches=fields.every(k=>typeof job[k]==="string"&&job[k].trim()&&archive?.[k]===job[k])&&
    Number.isSafeInteger(job.selectionVersion)&&job.selectionVersion>0&&archive.selectionVersion===job.selectionVersion&&
    archive.review?.version===job.reviewVersion&&matchesArchivedSelection(archive.review,archive.rows);
  return matches?{...job}:{...job,reviewRequired:true};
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
  const selection=before.selectionId,reviewVersion=before.reviewVersion;
  if(!selection||!targets.length||!isDeepStrictEqual(request.targets,targets)||
     request.selectionId!==selection)throw Error("INVALID_DELIVERY");
  await inspect();
  const after=readJob();
  verifyLease(after,request,clock());
  if(after.reviewVersion!==reviewVersion||after.selectionId!==selection||!isDeepStrictEqual(after.targets,targets))throw Error("SELECTION_BLOCKED");
  return {status:"draft_ready",publish:false};
}
export function leaseFailure(error){
  if(!["STALE_LEASE","SELECTION_BLOCKED"].includes(error?.message))throw error;
  return {status:409,body:{code:error.message}};
}

// Synthetic receipts. The inspector resolves fileRef locally and returns checked bytes.
// No transport or publication. Default to an isolated in-memory ledger.
function memoryLedger(){
 const accepted=new Map();
 return (key,receipt)=>{
   const previous=accepted.get(key);
   if(previous)return {...previous,replayed:true};
   const entry={receiptId:"makbuz-"+String(accepted.size+1).padStart(3,"0"),receipt};
   accepted.set(key,entry);
   return {...entry,replayed:false};
 };
}

// Only used with a disposable fixture database opened by the offline test.
export function sqliteLedger(db){
 db.exec("CREATE TABLE IF NOT EXISTS fixture_receipts (id INTEGER PRIMARY KEY, scope_key TEXT NOT NULL UNIQUE, payload TEXT NOT NULL)");
 const insert=db.prepare("INSERT INTO fixture_receipts(scope_key,payload) VALUES (?,?) ON CONFLICT(scope_key) DO NOTHING");
 const fetchReceipt=db.prepare("SELECT id,payload FROM fixture_receipts WHERE scope_key=?");
 return (key,receipt)=>{
   db.exec("BEGIN IMMEDIATE");
   try{
     const result=insert.run(key,JSON.stringify(receipt));
     const row=fetchReceipt.get(key);
     const entry={receiptId:"makbuz-"+String(row.id).padStart(3,"0"),receipt:JSON.parse(row.payload),replayed:result.changes===0};
     db.exec("COMMIT");
     return entry;
   }catch(error){db.exec("ROLLBACK");throw error}
 };
}

export function receiptInbox(record=memoryLedger()){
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
     if(!["publisherId","workId","translationId","editionId","selectionVersion","language","approvalId","selectionId","reviewVersion","targets"]
       .every(k=>isDeepStrictEqual(current[k],job[k])))throw Error("SELECTION_BLOCKED");
     const key=JSON.stringify([publisherId,workId,translationId,jobId]);
     const receipt={jobId,eventId,editionId,selectionVersion,approvalId,status:"draft_ready",outputs};
     // Keep the site's review revision private and stable across lease retries.
     const snapshot=job.reviewVersion===undefined?receipt:{...receipt,reviewVersion:job.reviewVersion};
     const entry=record(key,snapshot);
     if(!isDeepStrictEqual(entry.receipt,snapshot))return conflict();
     return {status:200,body:{receiptId:entry.receiptId,...structuredClone(receipt),replayed:entry.replayed}};
   }catch(error){return leaseFailure(error)}
 };
}

// Synthetic reply fixtures only. Bind the job to its original body and thread.
// Nothing here is registered as a route or written to the site database.
export function replyTranslationFixture(names,currentSource){
 const stored=new Map();
 function accept(source,job,result){
   const identity=["contributionId","replyId","rootReplyId","sourceVersion"];
   const id=v=>typeof v==="string"&&!!v.trim();
   const from=languageCode(source?.language,names),to=languageCode(job?.targetLanguage,names);
   if(!source||!job||!from||source.status!=="active"||source.media||source.withdrawn||
      !id(source.contributionId)||!id(source.replyId)||!id(source.content)||
      !(source.rootReplyId===null||id(source.rootReplyId)&&source.rootReplyId!==source.replyId)||
      !Number.isSafeInteger(source.sourceVersion)||source.sourceVersion<1||
      identity.some(k=>source[k]!==job[k])||source.content!==job.original||
      from!==languageCode(job.sourceLanguage,names))return {status:409,code:"STALE_SOURCE"};
   if(!to||to===from||!id(job.jobId)||!result||!id(result.text)||job.jobId!==result.jobId||
      to!==languageCode(result.targetLanguage,names)||identity.some(k=>result[k]!==job[k]))
     return {status:400,code:"INVALID_DELIVERY"};
   const key=JSON.stringify([...identity.map(k=>source[k]),to]);
   const record={reply_id:source.replyId,root_reply_id:source.rootReplyId,contribution_id:source.contributionId,
     source_language:from,target_language:to,original_content:source.content,translated_content:result.text};
   const entry={jobId:job.jobId,version:source.sourceVersion,record};
   if(stored.has(key)&&!isDeepStrictEqual(stored.get(key),entry))return {status:409,code:"RESULT_CONFLICT"};
   stored.set(key,entry);
   return {status:200,stored:true,jobId:job.jobId,contributionId:source.contributionId,
     replyId:source.replyId,rootReplyId:source.rootReplyId,sourceVersion:source.sourceVersion,targetLanguage:to};
 }
 function read(ids,target,aliases){
   const rows=[];
   for(const {record:r,version} of stored.values()){
     if(!ids.includes(r.reply_id)||r.target_language!==target||!aliases.includes(target))continue;
     const live=currentSource(r.reply_id);
     if(live?.status==="active"&&!live.withdrawn&&!live.media&&live.sourceVersion===version&&
        live.replyId===r.reply_id&&live.contributionId===r.contribution_id&&live.rootReplyId===r.root_reply_id&&
        live.content===r.original_content&&languageCode(live.language,names)===r.source_language)rows.push({...r});
   }
   return rows;
 }
 return {accept,read};
}

// K06 offline fixture. In a live integration the site must supply current trusted records.
export function samplePublisherPlan(){
  const source={publisherId:"yayin-01",workId:"eser-01",translationId:"ceviri-tr-01",sourceVersion:1};
  const permit={...source,permitId:"izin-01",active:true,allowedLanguages:["fr","en"]};
  const request={...source,permitId:permit.permitId,approvalId:"plan-01",targetLanguages:["en","fr"]};
  return {source,permit,approval:{...request,active:true,targetLanguages:[...request.targetLanguages]},request};
}

export function checkPublisherPlan({source,permit,approval,request}){
  const id=value=>typeof value==="string"&&value.trim().length>0;
  const sameSource=row=>["publisherId","workId","translationId","sourceVersion"].every(k=>row?.[k]===source[k]);
  if(!id(source?.publisherId)||!id(source.workId)||!id(source.translationId)||
     !Number.isSafeInteger(source.sourceVersion)||source.sourceVersion<1||!sameSource(request))
    throw Error("STALE_SOURCE");
  if(!sameSource(permit)||!id(permit.permitId)||permit.permitId!==request.permitId||
     permit.active!==true||!Array.isArray(permit.allowedLanguages))throw Error("PERMIT_REQUIRED");
  const targets=request.targetLanguages;
  if(!Array.isArray(targets)||!targets.length||new Set(targets).size!==targets.length||
     !Array.from(targets).every(lang=>id(lang)&&permit.allowedLanguages.includes(lang)))
    throw Error("LANGUAGE_NOT_ALLOWED");
  if(!sameSource(approval)||approval.active!==true||approval.permitId!==permit.permitId||
     !id(approval.approvalId)||approval.approvalId!==request.approvalId||
     !Array.isArray(approval.targetLanguages)||approval.targetLanguages.length!==targets.length||
     !targets.every((lang,i)=>lang===approval.targetLanguages[i]))throw Error("PLAN_APPROVAL_REQUIRED");
  return true;
}

// K06 synthetic decisions only. IDs are opaque to Studio, never parsed or incremented by it.
export function sampleDecisionHistory(){
  const state=samplePublisherPlan();
  let permitNumber=1,approvalNumber=1;
  const nextId=(prefix,n)=>prefix+"-"+String(n).padStart(2,"0");
  return {
    request:()=>structuredClone(state.request),
    check:request=>checkPublisherPlan({...state,request}),
    revokeApproval(){state.approval.active=false},
    revokePermit(){state.permit.active=false;state.approval.active=false},
    grantPermit(){
      state.permit={...state.permit,permitId:nextId("izin",++permitNumber),active:true};
      state.approval.active=false;
    },
    approve(targetLanguages){
      const request={...state.source,permitId:state.permit.permitId,
        approvalId:nextId("plan",approvalNumber+1),targetLanguages:structuredClone(targetLanguages)};
      const approval={...structuredClone(request),active:true};
      checkPublisherPlan({...state,approval,request});
      approvalNumber++;
      Object.assign(state,{approval,request});
      return structuredClone(request);
    }
  };
}
