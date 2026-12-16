export const mediaBucket="kevser-contributions";
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;

// Resolve the object exclusively from a currently listed contribution.
export async function readerMedia(db,slug,id){
  if(!uuid.test(id)||!slug||slug.length>300)return null;
  const {data:entry,error}=await db.rpc("book_comment_sections",{p_slug:slug})
    .eq("id",id).eq("status","active").maybeSingle();
  if(error)throw Error();
  if(!entry||entry.status!=="active"||entry.id!==id||!["image","video","audio"].includes(entry.type))return null;
  const file=await db.from("contribution_media").select("object_id,description,edition_id")
    .eq("contribution_id",id).eq("member_id",entry.user_id).eq("book_id",entry.book_id)
    .eq("kind",entry.type).maybeSingle();
  if(file.error)throw Error();
  if(!file.data||!uuid.test(file.data.object_id))return null;
  const edition=await db.from("classic_editions").select("language")
    .eq("id",file.data.edition_id).eq("book_id",entry.book_id).maybeSingle();
  if(edition.error)throw Error();
  if(!edition.data)return null;
  const signed=await db.storage.from(mediaBucket).createSignedUrl(file.data.object_id,120);
  if(signed.error||!signed.data?.signedUrl)throw Error();
  return {url:signed.data.signedUrl,kind:entry.type,description:file.data.description,language:edition.data.language};
}
