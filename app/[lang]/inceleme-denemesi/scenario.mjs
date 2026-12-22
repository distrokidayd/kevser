import {reportReview} from "../../lib/reportReview.mjs";
import {appealWindow} from "../../lib/appealWindow.mjs";

export const initial={
  now:Date.parse("2026-01-05T09:00:00Z"),log:[],
  row:{id:"sample",contribution_id:"note",contributions:{status:"active",user_id:"reader"},
    publisher_votes:[],appeals:[]}
};
export function view({row,now,reply}){
  const reviewer="Yayıncı "+(row.publisher_votes.length+1);
  const report=reportReview(reply?{...row,reply_id:"reply",contribution_id:null,discussion_replies:row.contributions,
    appeals:row.appeals.map(a=>({...a,reply_id:"reply",contribution_id:null}))}:row,reviewer,true,now,true);
  const period=appealWindow([row],now);
  const step=report.canVote?"vote":report.pendingAppeal?"resolve":
    period&&!period.expired?"appeal": "finished";
  return {...report,step,reviewer,expired:!!period?.expired,visible:row.contributions.status==="active"};
}
export function act(state,{type,reason}){
  if(type==="reset")return state.reply?{...initial,reply:true}:initial;
  const current=view(state);
  const row={...state.row,contributions:{...state.row.contributions}};
  let now=state.now,entry;
  if(current.step==="vote" && ["approve","reject"].includes(type)){
    now+=60000;
    row.publisher_votes=[...row.publisher_votes,{userId:current.reviewer,decision:type,votedAt:new Date(now).toISOString()}];
    if(type==="approve" && current.yes===1)row.contributions.status="suspended";
    entry=current.reviewer+(type==="approve"?" şikâyeti onayladı.":" şikâyeti reddetti.");
  }else if(current.step==="appeal" && type==="expire"){
    now=current.deadline;
    entry="24 saat içinde itiraz gelmedi. Katkı askıda kaldı.";
  }else if(current.step==="appeal" && type==="appeal" && reason?.trim()){
    row.appeals=[{id:"sample",user_id:"reader",contribution_id:"note",reason:reason.trim(),status:"pending"}];
    entry="Katkı sahibi itirazını yöneticinin incelemesine sundu.";
  }else if(current.step==="resolve" && ["accept","deny"].includes(type)){
    const restore=type==="accept";
    row.admin_decision=restore?"restore_from_appeal":"keep_suspended_from_appeal";
    row.appeals=[{...row.appeals[0],status:restore?"accepted":"rejected"}];
    if(restore)row.contributions.status="active";
    entry=restore?"Yönetici katkıyı yeniden görünür yaptı.":"Yönetici katkıyı askıda bıraktı.";
  }else return state;
  return {now,row,reply:state.reply,log:[...state.log,state.reply?entry.replace("Katkı","Yanıt").replace("katkıyı","yanıtı"):entry]};
}
