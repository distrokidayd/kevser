import {replyMediaEnabled} from "./sealPreview.mjs";
import {reportFields,reportReview,reviewMediaType} from "./reportReview.mjs";
export const mediaBucket="kevser-contributions";
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;

// Resolve the object exclusively from a currently listed contribution.
export async function readerMedia(db,slug,id,editionId=null){
  if(editionId!==null&&(typeof editionId!=="string"||!editionId.trim()||editionId.length>100))return null;
  if(!uuid.test(id)||!slug||slug.length>300)return null;
  const {data:entry,error}=await db.rpc("book_comment_sections",{p_slug:slug})
    .eq("id",id).eq("status","active").maybeSingle();
  if(error)throw Error();
  if(!entry||entry.status!=="active"||entry.id!==id||!["image","video","audio"].includes(entry.type))return null;
  return signEntry(db,entry,editionId);
}

// Recheck the decision and current role at playback time. No client-supplied object or contribution ID.
export async function reportMedia(db,reportId,member,env){
  if(!member||!uuid.test(reportId)||env.KEVSER_PUBLISHER_REVIEW!=="enabled")return null;
  const admin=member===env.ADMIN_USER_ID;
  const profile=await db.from("profiles").select("is_publisher").eq("id",member).maybeSingle();
  if(profile.error)throw Error();
  const publisher=profile.data?.is_publisher===true;
  if(!admin&&!publisher)return null;
  const replies=replyMediaEnabled(env);
  const {data:row,error}=await db.from("reports").select(reportFields(admin,replies,true)).eq("id",reportId).maybeSingle();
  if(error)throw Error();
  if(!row||row.id!==reportId)return null;
  const review=reportReview(row,member,admin,Date.now(),publisher);
  const kind=reviewMediaType(row,review,admin);
  if(!kind)return null;
  if(row.reply_id){
    const object=row.discussion_replies?.media_object;
    if(!replies||!uuid.test(object))return null;
    const signed=await db.storage.from(mediaBucket).createSignedUrl(object,120);
    if(signed.error||!signed.data?.signedUrl)throw Error();
    return {url:signed.data.signedUrl,kind};
  }
  return signEntry(db,row.contributions);
}

async function signEntry(db,entry,editionId=null){
  const id=entry.id;
  const file=await db.from("contribution_media").select("object_id,description,edition_id")
    .eq("contribution_id",id).eq("member_id",entry.user_id).eq("book_id",entry.book_id)
    .eq("kind",entry.type).maybeSingle();
  if(file.error)throw Error();
  if(!file.data||!uuid.test(file.data.object_id))return null;
  if(editionId!==null&&file.data.edition_id!==editionId)return null;
  const edition=await db.from("classic_editions").select("language")
    .eq("id",file.data.edition_id).eq("book_id",entry.book_id).maybeSingle();
  if(edition.error)throw Error();
  if(!edition.data)return null;
  const signed=await db.storage.from(mediaBucket).createSignedUrl(file.data.object_id,120);
  if(signed.error||!signed.data?.signedUrl)throw Error();
  return {url:signed.data.signedUrl,kind:entry.type,description:file.data.description,language:edition.data.language};
}

// Written links are processed separately. Media and its discussion stay on one edition.
export async function editionRows(db,rows,edition,entry=row=>row){
 const seen=new Set();
 const unique=rows.filter(row=>{
   const id=entry(row).id;
   if(seen.has(id))return false;
   seen.add(id);
   return true;
 });
 if(!edition)return unique;
 const media=unique.map(entry).filter(item=>["audio","video","image"].includes(item.type));
 const excluded=new Set(media.map(item=>item.id));
 for(let start=0;start<media.length;start+=75){
   const ids=media.slice(start,start+75).map(item=>item.id);
   const {data,error}=await db.from("contribution_media").select("contribution_id,edition_id")
     .eq("edition_id",edition).in("contribution_id",ids);
   if(error||!data)throw Error("MEDIA_EDITION");
   for(const item of data)if(item.edition_id===edition)excluded.delete(item.contribution_id);
 }
 return unique.filter(row=>!excluded.has(entry(row).id));
}
