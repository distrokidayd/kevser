import {publicName} from "./publication.mjs";

export const readerPageSize=10;
import {validAnchor} from "./readerLinks.mjs";
export {validAnchor};
function value(result){
 if(result.error)throw Error("Katkılar alınamadı.");
 return result.data;
}
// Match the book page's public selection rules, including entries removed by
// the selection procedure. No profile data or private appeal state is returned.
export async function visible(db,member,candidates){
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
export async function readerPage(db,source,page,withOrigins=false){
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
 if(withOrigins&&rows.length){
   const shown=rows.slice(0,readerPageSize);
   const metadata=value(await db.from("written_sections").select("contribution_id,origin")
     .in("contribution_id",shown.map(r=>r.id)));
   const origins=new Map(metadata.map(m=>[m.contribution_id,m.origin]));
   for(const r of shown)if(origins.has(r.id))r.origin=origins.get(r.id);
 }
 return {name:publicName(profile)||"Kevser okuru",rows:rows.slice(0,readerPageSize),more:rows.length>readerPageSize};
}
