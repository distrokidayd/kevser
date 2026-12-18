// Never expose request IDs or moderation data to the browser.
export function publicReply({id,user_id,content,created_at,status,score,author_answer,author_revision,author_nomination}){
  const row={id,user_id,content,created_at,status};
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
    .flatMap(t=>t.discussion_replies||[])
    .filter(r=>r.status===undefined||r.status==="active")
    .sort((a,b)=>(b.score??0)-(a.score??0)||
      (Date.parse(b.created_at)||0)-(Date.parse(a.created_at)||0)||
      String(a.id).localeCompare(String(b.id)));
}
export function canShowReplyForm(row,{sample,trialVotes,isLoaded,userId,editionKey}){
  return !!(row?.id&&!sample&&!trialVotes&&isLoaded&&userId&&!row.edition&&
    row.type!=="translation"&&(!row.origin||row.origin===editionKey));
}
