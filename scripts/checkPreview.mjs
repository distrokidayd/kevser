import {databaseKey} from "../app/lib/previewKey.mjs";
const env=process.env;
if(env.VERCEL_ENV==="preview"&&(env.KEVSER_TEST_SUPABASE_REF||env.VERCEL_GIT_COMMIT_REF==="codex/secim-usulu-parsomen")){
 const key=databaseKey(env);
 const headers={apikey:key};
 if(key.startsWith("eyJ"))headers.Authorization="Bearer "+key;
 const result=await fetch(env.NEXT_PUBLIC_SUPABASE_URL+"/rest/v1/classic_editions?select=id&id=eq.1497-grc",{
   headers,redirect:"error",signal:AbortSignal.timeout(15000)
 });
 if(!result.ok||(await result.json())[0]?.id!=="1497-grc")throw Error("Preview catalog check failed: "+result.status);
 console.log("Kevser preview catalog verified");
 const features=[
   ["enabled","contribution_media","member_id,book_id,digest,contribution_id,object_id,edition_id"],
   [env.KEVSER_EDITION_CREDITS,"edition_member_credits","edition_id,credit_role,credited_name,member_id,profile_source,classic_editions!inner(id,work_id,book_id,language,is_original)"],
   [env.KEVSER_READER_RELATIONS,"reader_connections","sender,recipient,accepted,created_at"],
   [env.KEVSER_READER_RELATIONS,"reader_follows","member_id,target_kind,target_id,created_at"],
   [env.KEVSER_SUHUF,"suhuf_pages","member,handle,visible,tabs,hidden,avatar,cover,wallpaper,revision,font,motion,tint"],
   [env.KEVSER_SUHUF,"suhuf_posts","id,member,kind,title,body,quoted_post,published,revision"],
   [env.KEVSER_BOOK_ROOMS,"book_room_posts","id,member,kind,event_id,body,title,venue,starts_at,link,created_at,image_object,request_id,request_hash,books!inner(slug)"],
   [env.KEVSER_READER_MESSAGES,"reader_messages","id,sender,recipient,body,request_id,created_at"],
   [env.KEVSER_WRITTEN_V2,"written_sections","contribution_id,origin,linked,title,summary,category,section"],
   [env.KEVSER_REPLY_MEDIA,"discussion_replies","id,media_kind,media_object,media_digest"],
   [env.KEVSER_REPLY_AUTHOR,"discussion_replies","id,root_reply_id,author_nomination,author_revision,reply_title,reply_summary,reply_language,discussion_threads!inner(contribution_id)"],
   [env.KEVSER_REPLY_VOTES,"discussion_replies","id,status,score"],
   [env.KEVSER_VOTE_HISTORY,"contribution_score_days","day,opening,high,low,closing,contributions!inner(status,type)"]
 ];
 for(const [flag,table,fields] of features){
   if(flag!=="enabled")continue;
   const url=new URL("/rest/v1/"+table,env.NEXT_PUBLIC_SUPABASE_URL);
   url.searchParams.set("select",fields);
   url.searchParams.set("limit","0");
   const check=await fetch(url,{method:"HEAD",headers,redirect:"error",signal:AbortSignal.timeout(15000)});
   if(!check.ok)throw Error("Preview schema check failed: "+table+" "+check.status);
   console.log("Kevser preview verified "+table+" "+fields.split(",").at(-1));
 }
}
