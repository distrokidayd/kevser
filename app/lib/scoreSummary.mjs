// Each active reply (including continuations) contributes its direct score once.
export function scoreSummary(score, replies){
  const main=Number(score??0);
  const seen=new Set();
  let delta=0;
  for(const reply of replies){
    if(reply.status && reply.status!=="active") continue;
    if(reply.id!=null && seen.has(reply.id)) continue;
    seen.add(reply.id);
    delta+=Number(reply.score??0);
  }
  const overall=main+delta;
  return {main,overall,display:delta>0?overall:"--"};
}

export function firstSelection(rows,{minimumMain=200,minimumOverall=300}={}){
  const unique=new Map(rows.map(row=>[row.id,row]));
  const eligible=[...unique.values()].filter(r=>r.main>=minimumMain||r.overall>=minimumOverall);
  eligible.sort((a,b)=>b.main-a.main||Date.parse(b.created_at)-Date.parse(a.created_at)||String(a.id).localeCompare(String(b.id)));
  return {count:eligible.length,selected:eligible.length>=40?eligible.slice(0,20):[]};
}

export function replyPoints(reply,unavailable=false){
 if(unavailable)return {direct:"…",thread:"…"};
 const format=n=>Number.isSafeInteger(n)&&n!==0?n.toLocaleString("tr-TR"):"–";
 return {direct:format(reply.withdrawn?0:reply.score),thread:format(reply.overall)};
}

export function linkedSummary(row){
 const totals=row.linkedTotals;
 if(!Number.isSafeInteger(totals?.count)||totals.count<0||!Number.isSafeInteger(totals.delta))return null;
 return {count:totals.count,display:scoreSummary(row.score,[{score:totals.delta}]).display};
}
