// The second distinct approval starts the appeal period, not the complaint date.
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
