export function roundImpact(round,floor){
  if(!round || round.remaining!==0 ||
     !Number.isInteger(floor) || floor>=0 || floor< -2147483648 ||
     !Number.isFinite(round.mean))return null;
  const cutoff=-round.mean<=floor ? -round.mean : null;
  const excluded=cutoff===null?[]:round.potential??(round.cutoff===cutoff?round.excluded:null);
  if(!Array.isArray(excluded))return null;
  const carried=round.waiting-round.places-excluded.filter(item=>item.qualified!==false).length;
  return {cutoff,excluded,carried,needed:round.nextThreshold-carried};
}

// Keep the review order and never fetch a root that was not nominated.
export function recommendedGroups(replies){
  const groups=new Map();
  for(const reply of replies){
    const id=reply.root||reply.id;
    if(!groups.has(id))groups.set(id,{id,hasRoot:false,rows:[]});
    const group=groups.get(id);
    if(reply.root)group.rows.push(reply);
    else{group.hasRoot=true;group.rows.unshift(reply)}
  }
  return [...groups.values()];
}

export function matchesSelectionSession(headers,sessionId){
 return typeof sessionId==="string"&&sessionId.length>0&&headers.get("x-kevser-session")===sessionId;
}

export function watchSelectionReview(win,doc,clear,reload){
 let paused=false;
 const hidden=()=>{
   if(doc.hidden){paused=true;clear()}
   else if(paused){paused=false;reload()}
 };
 const restore=event=>{if(event.persisted){paused=false;clear();reload()}};
 doc.addEventListener("visibilitychange",hidden);
 win.addEventListener("pageshow",restore);
 return ()=>{
   doc.removeEventListener("visibilitychange",hidden);
   win.removeEventListener("pageshow",restore);
 };
}

// A pending field remembers the server value the editor started from.
export function policyForm(policy,draft){
  const saved={main:String(policy.minimum_main??200),overall:String(policy.minimum_overall??300),floor:String(policy.removal_floor)};
  const values={...saved},pending={},conflicts=[];
  for(const key of Object.keys(saved)){
    const edit=draft[key];
    if(!edit||edit.value===saved[key])continue;
    if(key!=="floor"&&(policy.minimum_main==null||policy.minimum_overall==null))continue;
    values[key]=edit.value;
    pending[key]=edit;
    if(edit.base!==saved[key])conflicts.push(key);
  }
  return {saved,values,pending,conflicts};
}

export function replyReview(entries){
  const result={total:0,continuations:0,ranks:[]};
  entries.forEach((entry,index)=>{
    const replies=entry.recommendedReplies||[];
    result.total+=replies.length;
    const before=result.continuations;
    for(const group of recommendedGroups(replies)){
      if(!group.hasRoot)result.continuations+=group.rows.length;
    }
    if(result.continuations>before)result.ranks.push(index+1);
  });
  return result;
}

export function samePolicy(round,policy){
 if(!policy)return false;
 return !!policy.changed_at&&round?.policyVersion===policy.changed_at&&
   round.minimumMain===policy.minimum_main&&round.minimumOverall===policy.minimum_overall;
}
export function canConfirmRound(snapshot,requested){
 const round=snapshot?.round;
 return snapshot?.readOnly===false&&!!snapshot.selected&&(!requested||snapshot.selected===requested)&&
   round?.remaining===0&&Number.isInteger(round.edition)&&round.edition>=2&&
   typeof round.version==="string"&&round.version.length>0&&Array.isArray(round.selected)&&
   round.selected.length>0&&round.places===round.selected.length&&
   samePolicy(round,snapshot.policy)&&
   round.selected.every(entry=>entry?.id!=null&&entry.id!=="")&&
   new Set(round.selected.map(entry=>entry.id)).size===round.places;
}

export async function loadSelectionBook(books,requested,review){
 const selected=requested||books[0]?.slug||"";
 const book=books.find(item=>item.slug===selected);
 if(!book)return {selected,round:null,issue:books.length?"missing":"empty"};
 try{
   const {data,error}=await review(selected);
   if(!error&&data&&Array.isArray(data.selected)&&Array.isArray(data.excluded))
     return {selected,book,round:data,issue:null};
 }catch{
   // Keep the catalog usable even when a single review cannot be loaded.
 }
 return {selected,book,round:null,issue:"unavailable"};
}
