// Offline proposal only. Synthetic book from the supplied Suda Kalan Gök example.
// No database, account, publisher credentials, files or network required.
import {pathToFileURL} from "node:url";
import {createHash} from "node:crypto";

const ordered=[
 {"id":"genel","target":"book","title":"Kuyudan denize","type":"İnceleme","byline":"Eylül A.","paragraphs":["Avlu, kuyu ve akarsu. Her biri bir öncekinden biraz daha geniş bir göğe açılıyor. Bu üç şiiri birbirine bağlayan, suyun aldığı biçimler kadar okurun her seferinde başka bir yere bakması."],"permission":"test-only"},
 {"id":"serh","target":["r12","r12"],"title":"İki ayrı gök","type":"Şerh","byline":"Selin T.","paragraphs":["Üçüncü dizede gök hâlâ yerinde. Öyleyse kaybolan ne?","Son dize beni yeniden ilk dizeye, suya eğilen kişiye götürüyor. Kaybolan, göğün bir anlığına avucuna sığdığı o kısa an."],"quote":"Ben hangi göğü kaybettim bu gece?","permission":"test-only"},
 {"id":"aralik","target":["r11","r13"],"title":"Akşamdan sabaha","type":"İnceleme","byline":"Suna K.","paragraphs":["İlkinde bir taş, ikincisinde rüzgâr, üçüncüsünde bir kanat suya dokunuyor. Üç şiiri bir arada okurken zamanı bu üç küçük hareketle ölçtüm."],"permission":"test-only"},
 {"id":"avuc","target":["r12","r12"],"title":"Avuca sığan yıldız","type":"İnceleme","byline":"Cem D.","paragraphs":["Bir yıldızı tutmak için avucumu kapattığımda içindeki suyun parmaklarımın arasından geçtiğini düşündüm. Şiirin en küçük hareketinde kaybın ilk işareti var."],"permission":"test-only"}
];
const series={publisherId:"yayin-01",workId:"eser-01",translationId:"ceviri-tr-01"};
export function example(n){
 if(n!==2&&n!==3)throw Error("UNKNOWN_EDITION");
 return {...series,eventId:"deneme-00"+n,previousEditionId:"baski-0"+(n-1),editionId:"baski-0"+n,
   editionNumber:n,selectionVersion:1,language:"tr",
   approval:{id:"onay-0"+n,scope:"draft-only",publish:false},
   contributions:structuredClone(n===2?ordered.slice(0,3):ordered.slice(3))};
}
// Optional local experiment. An editorial nomination alone grants no permission.
// The review query already supplies thread order. Never reorder by votes.
const sampleReplies=[
 {id:"y1",root:null,content:"Gök, su durulunca yeniden görünür."},
 {id:"y2",root:"y1",content:"Ben de son dizeyi böyle okudum."},
 {id:"y3",root:null,content:"Taslakta bulunmaması gereken yanıt."}
];
const approvals=[
 {id:"y1",byline:"Okur A",permission:"test-only"},
 {id:"y2",byline:"Okur B",permission:"test-only"}
];
export function replyExample(recommendedReplies=sampleReplies,allowed=approvals){
 const job=example(2);
 job.eventId="deneme-002-yanit";
 job.selectionVersion=2;
 job.approval.id="onay-02-yanit";
 const main=job.contributions.find(row=>row.id==="serh");
 const seen=new Set();
 main.replies=[];
 for(const row of recommendedReplies){
   if(!row||row.withdrawn||row.deleted||row.suspended||
      (Object.hasOwn(row,"status")&&row.status!=="active")||
      (Object.hasOwn(row,"author_nomination")&&row.author_nomination!==true))
     throw Error("STALE_REPLY");
   if(!sampleReplies.some(r=>r.id===row.id&&r.root===row.root&&r.content===row.content)||
      seen.has(row.id)||row.media||row.legacyAnswer)throw Error("INVALID_REPLY");
   seen.add(row.id);
   const grants=allowed.filter(g=>g.id===row.id);
   if(!grants.length)continue;
   if(grants.length!==1||!approvals.some(g=>isDeepStrictEqual(g,grants[0])))throw Error("REPLY_PERMISSION");
   if(row.root&&!main.replies.some(r=>r.id===row.root))throw Error("MISSING_REPLY_ROOT");
   main.replies.push({...grants[0],root:row.root,paragraphs:[row.content]});
 }
 return job;
}
// Separate synthetic proposal. Do not infer permission from a missing root.
const continuation={...sampleReplies[1],status:"active",author_nomination:true};
const context={id:"y1",status:"active",author_nomination:false};
export function continuationExample(row=continuation,root=context,grant=approvals[1]){
 if(!isDeepStrictEqual(row,continuation)||!isDeepStrictEqual(root,context))throw Error("STALE_REPLY");
 if(!isDeepStrictEqual(grant,approvals[1]))throw Error("REPLY_PERMISSION");
 const job=example(2);
 job.eventId="deneme-002-devam";
 job.selectionVersion=3;
 job.approval.id="onay-02-devam";
 job.contributions.find(c=>c.id==="serh").replies=[
   {...grant,root:null,continuationOnly:true,paragraphs:[row.content]}
 ];
 return job;
}
function digest(bytes){return createHash("sha256").update(bytes).digest("hex")}

// A transport fixture, not an EPUB or a successful EPUBCheck report.
export function mockReturn(job){
 const bytes=Buffer.from(JSON.stringify(job));
 const result={eventId:job.eventId,editionId:job.editionId,selectionVersion:job.selectionVersion,
   status:"draft_ready",outputs:[{target:"kevser",language:job.language,
   fileRef:"fixture/"+job.eventId+".json",sha256:digest(bytes),report:{epubcheck:"not_run"}}]};
 return {result,bytes};
}

export function checkExample(job,result,bytes){
 const expected=job.selectionVersion===3?continuationExample():job.selectionVersion===2?replyExample():example(job.editionNumber);
 if(job.publisherId!==expected.publisherId)throw Error("PUBLISHER_MISMATCH");
 if(job.contributions.some(c=>c.permission!=="test-only")||job.approval?.publish!==false)throw Error("PERMISSION");
 if(!Array.isArray(result.outputs)||result.outputs.length!==1)throw Error("OUTPUT_COUNT");
 for(const key of ["eventId","editionId","selectionVersion"]){
   if(result[key]!==expected[key])throw Error("STALE_RESULT");
 }
 const out=result.outputs[0];
 if(result.status!=="draft_ready"||out.target!=="kevser"||out.language!=="tr"||
   out.fileRef!=="fixture/"+expected.eventId+".json"||out.report?.epubcheck!=="not_run")throw Error("OUTPUT_MISMATCH");
 if(out.sha256!==digest(bytes))throw Error("DIGEST_MISMATCH");
 const restored=JSON.parse(bytes.toString("utf8"));
 // Compare the source and echo to the independent reference, preserving array order.
 if(!isDeepStrictEqual(job,expected)||!isDeepStrictEqual(restored,expected))throw Error("SELECTION_MISMATCH");
 return {editionId:job.editionId,ids:restored.contributions.map(c=>c.id),publish:false};
}
import {isDeepStrictEqual} from "node:util";
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const exchange=[2,3].map(n=>{
   const job=example(n),{result,bytes}=mockReturn(job);
   return {job,mockResult:result,checked:checkExample(job,result,bytes)};
 });
 console.log(JSON.stringify({fixtureOnly:true,book:"Suda Kalan Gök",exchange},null,2));
}

// Site-only dependency index for the offline fixture. Never export the unselected parent.
export function exampleReview(){
 const jobs=[example(2),replyExample(),continuationExample(),example(3)];
 const blocked=new Set();
 const dependencies=new Map();
 for(const job of jobs){
   const ids=new Set();
   for(const main of job.contributions){
     ids.add(main.id);
     for(const reply of main.replies||[]){
       ids.add(reply.id);
       if(reply.continuationOnly)ids.add(context.id);
     }
   }
   dependencies.set(job.eventId,ids);
 }
 return {
   invalidate(source,type){
     if(!["permission.revoked","selection.suspended"].includes(type))throw Error("INVALID_EVENT");
     const affectedSelectionIds=[];
     for(const [id,ids] of dependencies){
       if(ids.has(source)){
         affectedSelectionIds.push(id);
         blocked.add(id);
       }
     }
     if(!affectedSelectionIds.length)throw Error("UNKNOWN_SOURCE");
     return {type,affectedSelectionIds};
   },
   receive(job,result,bytes){
     if(blocked.has(job.eventId))throw Error("SELECTION_BLOCKED");
     return checkExample(job,result,bytes);
   }
 };
}

// Offline only. Scope and manifests come from site-side records, not a Studio request.
// Use a LEFT JOIN so that pre-migration entries cannot disappear from the review.
export function selectionImpact(scope,manifests,source,type){
 const id=value=>typeof value==="string"&&value.trim().length>0;
 const fields=["publisherId","workId","translationId"];
 if(!fields.every(field=>id(scope?.[field]))||!id(source))throw Error("INVALID_SCOPE");
 if(!["selection.suspended","permission.revoked"].includes(type))throw Error("INVALID_EVENT");
 const affectedSelectionIds=[],reviewRequired=[],seen=new Set();
 for(const job of manifests){
   if(!fields.every(field=>job[field]===scope[field]))continue;
   const {eventId,reviewVersion,expectedCount,rows}=job;
   if(!id(eventId)||seen.has(eventId))throw Error("INVALID_SELECTION");
   seen.add(eventId);
   const entries=new Set();
   let affected=false;
   let unknown=!id(reviewVersion)||!Array.isArray(rows)||!Number.isSafeInteger(expectedCount)||
     expectedCount<1||rows.length!==expectedCount;
   for(const row of Array.isArray(rows)?rows:[]){
     const main=row?.contribution_id;
     if(!id(main)||entries.has(main))unknown=true;
     entries.add(main);
     if(main===source)affected=true;
     if(!row||row.review_version!==reviewVersion||!Array.isArray(row.replies)){
       unknown=true;continue;
     }
     for(const reply of row.replies){
       if(!id(reply?.id)||!(reply.root===null||id(reply.root))){unknown=true;continue}
       if(reply.id===source||reply.root===source)affected=true;
     }
   }
   if(unknown)reviewRequired.push(eventId);
   if(affected)affectedSelectionIds.push(eventId);
 }
 return {reviewRequired,notice:affectedSelectionIds.length?{type,affectedSelectionIds}:null};
}

// Offline preflight. The site retains every issued selection, including undelivered ones.
// The clearance is a separate site-side decision made AFTER reviewing the suspension.
// Capture at review time from the site's complete issuance log. Do not derive
// this from the candidate or from an incoming Studio acknowledgement.
export function selectionCheckpoint(history,scope){
 const valid=x=>typeof x==="string"&&x.trim()===x&&!!x;
 const fields=["publisherId","workId","translationId"];
 if(!Array.isArray(history)||!fields.every(k=>valid(scope?.[k])))throw Error("REVIEW_REQUIRED");
 const events=new Set(),approvals=new Set(),versions=new Set(),entries=[];
 for(const row of history){
   if(!fields.every(k=>scope[k]===row?.[k]))continue;
   const {editionId,eventId,selectionVersion,approval}=row;
   const key=JSON.stringify([editionId,selectionVersion]);
   if(!valid(editionId)||!valid(eventId)||!valid(approval?.id)||
      !Number.isSafeInteger(selectionVersion)||selectionVersion<1||
      events.has(eventId)||approvals.has(approval.id)||versions.has(key))throw Error("REVIEW_REQUIRED");
   events.add(eventId);
   approvals.add(approval.id);
   versions.add(key);
   entries.push({eventId,editionId,selectionVersion,approvalId:approval.id});
 }
 const {publisherId,workId,translationId}=scope;
 return {publisherId,workId,translationId,entries:entries.sort((a,b)=>a.eventId<b.eventId?-1:1)};
}

export function checkReselection(history,notice,clearance,candidate){
 const id=v=>typeof v==="string"&&v.trim()===v&&v.length>0;
 const sameWork=row=>["publisherId","workId","translationId"].every(k=>id(notice?.[k])&&row?.[k]===notice[k]);
 if(notice?.type==="permission.revoked")throw Error("PERMISSION_REVOKED");
 if(notice?.type!=="selection.suspended"||!id(notice.eventId)||!sameWork(candidate)||!id(candidate.editionId))throw Error("INVALID_SCOPE");
 const affected=notice.affectedSelectionIds;
 if(!Array.isArray(affected)||!affected.length||new Set(affected).size!==affected.length||!affected.every(id))throw Error("INVALID_SELECTION");
 const checkpoint=selectionCheckpoint(history,notice);
 if(!isDeepStrictEqual(checkpoint,clearance?.checkpoint))throw Error("REVIEW_REQUIRED");
 const scoped=history.filter(sameWork);
 const prior=scoped.filter(row=>row.editionId===candidate.editionId);
 const known=new Set(scoped.map(r=>r.eventId));
 if(known.has(notice.eventId)||!affected.every(key=>known.has(key))||
    !prior.some(r=>affected.includes(r.eventId)))
   throw Error("REVIEW_REQUIRED");
 if(!id(candidate.eventId)||candidate.eventId===notice.eventId||scoped.some(r=>r.eventId===candidate.eventId))throw Error("STALE_EVENT");
 if(!Number.isSafeInteger(candidate.selectionVersion)||prior.some(r=>candidate.selectionVersion<=r.selectionVersion))throw Error("STALE_VERSION");
 if(!id(candidate.approval?.id)||scoped.some(r=>r.approval?.id===candidate.approval.id)||
    candidate.approval.scope!=="draft-only"||candidate.approval.publish!==false||
    clearance?.suspensionId!==notice.eventId||clearance?.restored!==true||
    !isDeepStrictEqual(clearance.approvedSelection,candidate))throw Error("NEW_APPROVAL_REQUIRED");
 return {eventId:candidate.eventId,selectionVersion:candidate.selectionVersion,publish:false};
}

export function selectionNotice(scope,manifests,source,type,eventId){
 const impact=selectionImpact(scope,manifests,source,type);
 if(impact.reviewRequired.length)throw Error("REVIEW_REQUIRED");
 if(!impact.notice)return null;
 if(typeof eventId!=="string"||!eventId.trim()||manifests.some(m=>m.eventId===eventId))throw Error("INVALID_EVENT");
 const {publisherId,workId,translationId}=scope;
 return {type,eventId,publisherId,workId,translationId,
   affectedSelectionIds:impact.notice.affectedSelectionIds,
   ...(type==="permission.revoked"?{contributionId:source}:{})};
}

// Internal offline gate only. Source identifiers never become a Studio payload.
// SQL row order is unspecified. Reply order within each selected item is binding.
export function matchesArchivedSelection(review,rows){
 if(typeof review?.version!=="string"||!review.version.trim()||
   !Array.isArray(review.selected)||!review.selected.length||
   !Array.isArray(rows)||rows.length!==review.selected.length)return false;
 const entries=new Map(rows.map(row=>[row?.contribution_id,row]));
 const replies=new Set();
 for(const item of review.selected){
   const row=entries.get(item?.id);
   if(!row||typeof item?.id!=="string"||!item.id.trim()||row.review_version!==review.version||
     !Number.isSafeInteger(item.score)||row.score!==item.score||
     !Array.isArray(item.recommendedReplies)||!Array.isArray(row.replies)||
     row.replies.length!==item.recommendedReplies.length)return false;
   entries.delete(item.id);
   for(const [i,reply] of item.recommendedReplies.entries()){
     if(typeof reply?.id!=="string"||!reply.id.trim()||replies.has(reply.id)||
        !(reply.root===null||typeof reply.root==="string"&&reply.root.trim()&&reply.root!==reply.id)||
        !isDeepStrictEqual(row.replies[i],{id:reply.id,root:reply.root}))return false;
     replies.add(reply.id);
   }
 }
 return entries.size===0;
}
