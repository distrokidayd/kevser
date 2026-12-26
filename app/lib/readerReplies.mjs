// Never expose request IDs or moderation data to the browser.
export function publicReply({id,media_kind,reply_title,reply_summary,reply_language,root_reply_id,user_id,content,created_at,status,score,author_answer,author_revision,author_nomination}){
  const row={id,user_id,content,created_at,status};
  if(media_kind==="audio"||media_kind==="video")row.media=media_kind;
  if(reply_title)row.title=reply_title;
  if(reply_summary)row.summary=reply_summary;
  if(reply_language)row.language=reply_language;
  if(root_reply_id)row.root_reply_id=root_reply_id;
  if(Number.isSafeInteger(score))row.score=score;
  if(status==="active"&&Number.isSafeInteger(author_revision)){
    row.author_revision=author_revision;
    row.author_answer=author_answer||"";
    row.author_nomination=author_nomination===true;
  }
  return row;
}
export function rankedReplies(threads,contribution){
  return threads.filter(t=>t.contribution_id===contribution)
    .flatMap(t=>seriesRows(t.discussion_replies||[]))
    .sort((a,b)=>(b.score??0)-(a.score??0)||
      (Date.parse(b.created_at)||0)-(Date.parse(a.created_at)||0)||
      String(a.id).localeCompare(String(b.id)));
}
export function canShowReplyForm(row,{sample,trialVotes,isLoaded,userId,editionKey}){
  return !!(row?.id&&!sample&&!trialVotes&&isLoaded&&userId&&!row.edition&&
    row.type!=="translation"&&(!row.origin||row.origin===editionKey));
}

// Both the contribution score and the visible series must count the same rows.
function seriesRows(rows){
  const unique=new Map();
  for(const row of rows){
    if(row.id==null||unique.has(row.id))continue;
    if(!row.root_reply_id&&(row.withdrawn||row.status==="withdrawn")){
      unique.set(row.id,{id:row.id,created_at:row.created_at,withdrawn:true,content:"Bu yanıt sahibi tarafından silindi."});
    }else if(!row.withdrawn&&(row.status===undefined||row.status==="active")){
      unique.set(row.id,row);
    }
  }
  const kept=[],continued=new Set();
  for(const row of unique.values()){
    if(row.root_reply_id){
      const root=unique.get(row.root_reply_id);
      if(!root||root.root_reply_id)continue;
      continued.add(root.id);
    }
    kept.push(row);
  }
  return kept.filter(r=>!r.withdrawn||continued.has(r.id));
}
export function groupSeries(rows){
  rows=seriesRows(rows);
  const roots=rows.filter(row=>!row.root_reply_id);
  const groups=new Map(roots.map(row=>[row.id,{...row,series:[],overall:row.score??0}]));
  for(const row of rows){
    const group=groups.get(row.root_reply_id);
    if(!group)continue;
    group.series.push(row);
    group.overall+=row.score??0;
  }
  for(const group of groups.values())group.series.sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at)||String(a.id).localeCompare(String(b.id)));
  return [...groups.values()];
}

// An empty root retains only the thread position. Never return its former content or owner.
export function visibleReplies(rows,userId){
  const roots=new Set(rows.filter(r=>!r.root_reply_id&&["active","withdrawn",undefined].includes(r.status)).map(r=>r.id));
  const continued=new Set(rows.filter(r=>r.root_reply_id&&r.status==="active").map(r=>r.root_reply_id));
  return rows.flatMap(row=>{
    if(row.root_reply_id&&!roots.has(row.root_reply_id))return [];
    if(row.status==="withdrawn"&&!row.root_reply_id&&continued.has(row.id)){
      return [{id:row.id,created_at:row.created_at,withdrawn:true,content:"Bu yanıt sahibi tarafından silindi."}];
    }
    if(row.status===undefined||row.status==="active"||(userId&&row.user_id===userId&&row.status==="suspended"))return [publicReply(row)];
    return [];
  });
}

export function nominationSummary(rows,chosen,member){
 let added=0,removed=0;
 const recipients=new Set();
 for(const row of rows){
   const next=chosen.has(row.id);
   if(next===!!row.author_nomination)continue;
   if(next)added++;else removed++;
   if(row.user_id&&row.user_id!==member)recipients.add(row.user_id);
 }
 return {added,removed,notify:recipients.size};
}

export function visibleThread(thread,userId){
 const rows=thread.discussion_replies||[];
 const hideStarter=rows.some(r=>!r.root_reply_id&&r.user_id===thread.started_by&&
   (r.status==="withdrawn"||r.status==="suspended"));
 return {...thread,started_by:hideStarter?null:thread.started_by,discussion_replies:visibleReplies(rows,userId)};
}

export function suspendedReplies(threads,member){
  if(!member)return [];
  const own=new Map();
  for(const thread of threads){
    for(const reply of thread.discussion_replies||[]){
      if(reply.id&&reply.status==="suspended"&&reply.user_id===member)own.set(reply.id,reply);
    }
  }
  return [...own.values()].sort((a,b)=>(b.appeal?.end||0)-(a.appeal?.end||0));
}

export function activeDiscussions(threads,comments){
  const visible=new Set(comments.filter(row=>row.status==="active").map(row=>row.id));
  return threads.filter(thread=>visible.has(thread.contribution_id));
}

// Store navigation references only. Resolve content and scores against the current feed.
export function readerSnapshot(view){
  if(!view)return null;
  const result={};
  for(const key of ["title","guide","missing","offset"])if(view[key]!==undefined)result[key]=view[key];
  for(const key of ["answer","row","details"])if(view[key])result[key]={id:view[key].id};
  if(view.list)result.list=view.list.map(({id,edition})=>({id,edition}));
  if(view.parent)result.parent=readerSnapshot(view.parent);
  return result;
}

// A dialog can outlive the contribution it was opened from.
export function currentReaderView(snapshot,rows,published=[]){
  if(!snapshot)return null;
  const active=new Map([...rows,...published].filter(row=>row.status==="active").map(row=>[row.id,row]));
  function resolve(view){
    if(!view)return null;
    const parent=resolve(view.parent);
    if(view.answer&&!parent?.row)return {missing:true,parent:parent?.parent};
    if(view.row||view.details){
      const key=view.row?"row":"details";
      const item=active.get(view[key].id);
      if(!item)return {missing:true,parent:view.details?parent?.parent:parent};
      return {...view,[key]:item,parent};
    }
    if(view.list)return {...view,list:view.list.map(r=>active.get(r.id)).filter((r,i)=>r&&r.edition===view.list[i].edition)};
    return {...view,parent};
  }
  return resolve(snapshot);
}

// Browser back/forward restoration can also dispatch visibilitychange.
export function watchReaderReturn(win,doc,refresh){
  let timer=null;
  function schedule(event){
    if(event.type==="pageshow"&&!event.persisted)return;
    if(timer!==null)win.clearTimeout(timer);
    timer=null;
    if(doc.visibilityState!=="visible")return;
    timer=win.setTimeout(()=>{
      timer=null;
      if(doc.visibilityState==="visible")refresh();
    },150);
  }
  doc.addEventListener("visibilitychange",schedule);
  win.addEventListener("pageshow",schedule);
  return ()=>{
    if(timer!==null)win.clearTimeout(timer);
    doc.removeEventListener("visibilitychange",schedule);
    win.removeEventListener("pageshow",schedule);
  };
}

export function readerHeaders(userId,sessionId){
 return userId&&sessionId?{"x-kevser-member":userId,"x-kevser-session":sessionId}:{};
}
export function matchesReader(headers,{userId,sessionId}){
 if(!userId)return !headers.has("x-kevser-member")&&!headers.has("x-kevser-session");
 return !!sessionId&&headers.get("x-kevser-member")===userId&&headers.get("x-kevser-session")===sessionId;
}
