import {publicName} from "./publication.mjs";

export const readerPageSize=10;
export function validAnchor(id){
 return typeof id==="string"&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id);
}
function value(result){
 if(result.error)throw Error("Katkılar alınamadı.");
 return result.data;
}
// Match the book page's public selection rules, including entries removed by
// the selection procedure. No profile data or private appeal state is returned.
async function visible(db,member,candidates){
 const groups=new Map();
 for(const row of candidates){
   const slug=row.books?.slug;
   if(!slug)continue;
   if(!groups.has(slug))groups.set(slug,[]);
   groups.get(slug).push(row.id);
 }
 const entries=new Map();
 for(const [slug,ids] of groups){
   const rows=value(await db.rpc("book_comment_sections",{p_slug:slug})
     .select("id,user_id,status,type,content,created_at,edition")
     .eq("status","active").eq("user_id",member).in("id",ids));
   for(const r of rows){
     if(r.status!=="active"||r.user_id!==member||!ids.includes(r.id)||r.type==="translation")continue;
     entries.set(r.id,{id:r.id,slug,type:r.type,content:r.content,created:r.created_at,edition:r.edition});
   }
 }
 return candidates.map(c=>entries.get(c.id)).filter(Boolean);
}
export async function readerPage(db,source,page){
 if(!validAnchor(source)||!Number.isSafeInteger(page)||page<1)return null;
 const anchor=value(await db.from("contributions").select("id,user_id,books!inner(slug)").eq("id",source).eq("status","active").maybeSingle());
 if(!anchor?.user_id||!(await visible(db,anchor.user_id,[anchor])).length)return null;
 const profile=value(await db.from("profiles").select("username,email").eq("id",anchor.user_id).maybeSingle());
 if(!profile)return null;
 const rows=[];
 const start=(page-1)*readerPageSize;
 let seen=0;
 for(let offset=0;;offset+=30){
   const candidates=value(await db.from("contributions").select("id,books!inner(slug)")
     .eq("user_id",anchor.user_id).eq("status","active").neq("type","translation")
     .order("created_at",{ascending:false,nullsFirst:false}).order("id").range(offset,offset+29));
   for(const row of await visible(db,anchor.user_id,candidates)){
     if(seen++>=start)rows.push(row);
     if(rows.length>readerPageSize)break;
   }
   if(candidates.length<30||rows.length>readerPageSize)break;
 }
 if(page>1&&!rows.length)return null;
 return {name:publicName(profile)||"Kevser okuru",rows:rows.slice(0,readerPageSize),more:rows.length>readerPageSize};
}
