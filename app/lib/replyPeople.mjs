// Resolve only visible profiles for the replies actually returned to a signed-in reader.
export async function attachReplyPeople(db,threads,viewer){
 if(!viewer)return;
 const replies=threads.flatMap(t=>t.discussion_replies||[]).filter(r=>r.user_id&&r.status==="active"&&!r.withdrawn);
 const ids=[...new Set(replies.map(r=>r.user_id))],profiles=new Map();
 for(let i=0;i<ids.length;i+=75){
   try{
     const {data,error}=await db.from("suhuf_pages").select("member,handle,display_name,visible")
       .eq("visible",true).in("member",ids.slice(i,i+75));
     if(error)continue;
     for(const p of data||[])if(p.visible===true&&/^[a-z0-9_]{3,32}$/.test(p.handle))
       profiles.set(p.member,{handle:p.handle,name:p.display_name});
   }catch{ /* The discussion remains readable if profiles are unavailable. */ }
 }
 for(const r of replies)if(profiles.has(r.user_id))r.profile=profiles.get(r.user_id);
}
