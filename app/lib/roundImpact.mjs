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
 const hidden=()=>{if(doc.hidden)clear()};
 const restore=event=>{if(event.persisted){clear();reload()}};
 doc.addEventListener("visibilitychange",hidden);
 win.addEventListener("pageshow",restore);
 return ()=>{
   doc.removeEventListener("visibilitychange",hidden);
   win.removeEventListener("pageshow",restore);
 };
}
