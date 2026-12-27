import {appealWindow} from "./appealWindow.mjs";

export function reportFields(admin,replies=false,playback=false){
  return "id,contribution_id,reply_id,reason,created_at,publisher_votes,admin_decision,admin_decided_at,"+
    "contributions(id,book_id,type,content,status,user_id),discussion_replies(content,status,user_id"+
    (replies?",id,media_kind"+(playback?",media_object":""):"")+")"+
    (admin?",appeals(id,reason,status,contribution_id,reply_id,user_id,admin_decision,admin_decided_at)":"");
}

export function reviewMediaType(row,review,admin){
  if(row.reply_id){
    const reply=row.discussion_replies;
    if(row.contribution_id||reply?.id!==row.reply_id||!["audio","video"].includes(reply.media_kind))return null;
    return review.canVote||(admin&&review.pendingAppeal&&review.yes===2)?reply.media_kind:null;
  }
  const entry=row.contributions;
  if(row.reply_id||!row.contribution_id||entry?.id!==row.contribution_id||
    !["image","audio","video"].includes(entry.type))return null;
  if(review.canVote||(admin&&review.pendingAppeal&&review.yes===2))return entry.type;
  return null;
}

export function reportReview(row,member,admin,now=Date.now(),publisher=false){
  const seen=new Set(), votes=[];
  let yes=0,no=0;
  for(const v of Array.isArray(row.publisher_votes)?row.publisher_votes:[]){
    if(!v?.userId||seen.has(v.userId)||!["approve","reject"].includes(v.decision))continue;
    seen.add(v.userId);
    votes.push({decision:v.decision});
    if(v.decision==="approve")yes++;else no++;
    if(yes===2||no===2)break;
  }
  const target=row.reply_id?row.discussion_replies:row.contributions;
  const valid=!!row.reply_id!==!!row.contribution_id;
  const window=valid?appealWindow([row],now):null;
  const appeal=admin && valid && target?.user_id && row.appeals?.find(a=>
    (row.reply_id?a.reply_id===row.reply_id&&!a.contribution_id:a.contribution_id===row.contribution_id&&!a.reply_id)
    && a.user_id===target.user_id);
  const status=row.admin_decision==="restore_from_appeal"?"İtiraz kabul edildi":
    row.admin_decision==="keep_suspended_from_appeal"?"İtiraz reddedildi":
    row.admin_decision||row.admin_decided_at?"Karar verildi":
    appeal?.status==="pending"?"Yönetici kararı bekleniyor":no===2?"Şikâyet reddedildi":
    yes===2?(target?.status==="suspended"?"Askıya alındı":"İki onay kaydedildi"):"Yayıncı incelemesinde";
  return {id:row.id,content_id:row.reply_id||row.contribution_id,reason:row.reason,
    created_at:row.created_at,status,kind:row.reply_id?"Yanıt":"Katkı",
    text:row.reply_id?row.discussion_replies?.content:row.contributions?.content,
    publisher_votes:votes,yes,no,voted:seen.has(member),
    pendingAppeal:!!(appeal?.status==="pending" && !appeal.admin_decision && !appeal.admin_decided_at && target?.status==="suspended"
      && !row.admin_decision && !row.admin_decided_at),
    canVote:publisher && !seen.has(member) && valid && target?.status==="active"
      && !row.admin_decision && !row.admin_decided_at && yes<2 && no<2,
    deadline:window?.end,appeal:appeal?{id:appeal.id,reason:appeal.reason,status:appeal.status}:null};
}

// This header only detects a stale tab. Server authentication still supplies the actor.
export function sameReviewMember(request,userId){
  return !!userId&&request.headers.get("x-kevser-member")===userId;
}

export function publisherReviewAccess(request,userId,adminId,sharedPreview,sessionId){
 if(!userId||userId!==adminId||sharedPreview)return 403;
 return sameReviewMember(request,userId)&&sessionId&&request.headers.get("x-kevser-session")===sessionId?200:409;
}

export function reviewList(rows,appealsOnly){
  return appealsOnly?rows.filter(row=>row.appeal?.id):rows;
}

export function publisherQueue(rows,scope){
  if(scope==="available")return rows.filter(row=>row.canVote&&!row.voted);
  if(scope==="voted")return rows.filter(row=>row.voted);
  return rows;
}
