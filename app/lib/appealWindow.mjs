// The second distinct approval starts the appeal period, not the complaint date.
export function visibleContributions(rows,member){
  return rows.filter(row=>row.status==="active" ||
    (row.status==="suspended" && member && row.user_id===member));
}
export function authorAppeal(reports,member,now=Date.now()){
  const window=appealWindow(reports,now);
  if(!window)return {state:"closed"};
  const matching=reports.find(report=>report.id===window.reportId);
  const sent=matching.appeals?.some(a=>a.user_id===member&&(matching.reply_id?a.reply_id===matching.reply_id&&!a.contribution_id:a.contribution_id===matching.contribution_id&&!a.reply_id));
  return {state:sent?"sent":window.expired?"expired":"open",end:window.end};
}
export function appealWindow(reports, now = Date.now()) {
  let latest = null;
  for (const report of reports) {
    if (!Array.isArray(report.publisher_votes)) continue;
    const seen = new Set();
    let approvals = 0, rejections = 0;
    for (const vote of report.publisher_votes) {
      if (!vote?.userId || seen.has(vote.userId)) continue;
      if (!["approve","reject"].includes(vote.decision)) continue;
      seen.add(vote.userId);
      if (vote.decision === "reject") {
        if (++rejections === 2) break;
      } else if (++approvals === 2) {
        const start = Date.parse(vote.votedAt);
        if (!Number.isFinite(start) || start > now) return null;
        if (!latest || start > latest.start) latest = {report,start};
        break;
      }
    }
  }
  if (!latest || latest.report.admin_decision || latest.report.admin_decided_at) return null;
  const end = latest.start + 86400000;
  return {reportId:latest.report.id,end,expired:now >= end};
}

export function validReviewTarget(contribution,reply){
 const id=contribution??reply;
 return (contribution==null)!==(reply==null)&&typeof id==="string"&&
   /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id);
}

export async function attachReplyAppeals(db,threads,member,now=Date.now()){
  if(!member)return;
  const replies=threads.flatMap(t=>t.discussion_replies||[])
    .filter(r=>r.status==="suspended"&&r.user_id===member&&r.id);
  for(let start=0;start<replies.length;start+=75){
    const batch=replies.slice(start,start+75);
    const {data,error}=await db.from("reports")
      .select("id,reply_id,publisher_votes,admin_decision,admin_decided_at,appeals(user_id,reply_id,contribution_id)")
      .is("contribution_id",null).in("reply_id",batch.map(r=>r.id));
    for(const reply of batch){
      reply.appeal=error||!Array.isArray(data)?{state:"unavailable"}:
        authorAppeal(data.filter(r=>r.reply_id===reply.id),member,now);
    }
  }
}

export function cardReportTarget(row,reply,member){
 const entry=reply??row;
 if(!member||!entry||entry.user_id===member||entry.withdrawn||
    (entry.status&&entry.status!=="active")||row?.status==="suspended")return null;
 const target=reply?{reply_id:reply.id}:{contribution_id:row.id};
 return validReviewTarget(target.contribution_id,target.reply_id)?target:null;
}

export function sameComplaint(saved,request){
  return !!saved&&saved.reported_by===request.reported_by&&
    saved.contribution_id===request.contribution_id&&saved.reply_id===request.reply_id&&
    saved.reason===request.reason;
}
