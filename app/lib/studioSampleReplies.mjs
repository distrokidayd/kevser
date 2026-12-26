import {isDeepStrictEqual} from "node:util";
import {example} from "./studioSample.mjs";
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
export const context={id:"y1",status:"active",author_nomination:false};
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

// Only the approved rendering fields cross the server/client boundary.
export function sampleReplyView(mode="dizi"){
 if(mode!=="dizi"&&mode!=="devam")throw Error("UNKNOWN_SAMPLE");
 const job=mode==="devam"?continuationExample():replyExample();
 const row=job.contributions.find(c=>c.id==="serh");
 return {parent:row.id,entries:row.replies.map(({byline,paragraphs,root,continuationOnly})=>({
   byline,paragraphs,continued:root!==null,...(continuationOnly?{standalone:true}:{})
 }))};
}
