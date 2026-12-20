import {centralProfiles,publicHandles} from "./readerSuhuf.mjs";
import {editionTranslator} from "./discussionShelf.mjs";
import {visible,validAnchor} from "./readerPage.mjs";

async function publicSource(db,member,source){
 if(!validAnchor(source))return null;
 try{
   const {data,error}=await db.from("contributions").select("id,user_id,books!inner(slug)")
     .eq("id",source).eq("user_id",member).eq("status","active").maybeSingle();
   if(error||data?.user_id!==member||data.id!==source)return null;
   return (await visible(db,member,[data])).length?source:null;
 }catch{return null}
}

export async function editionMembers(db,edition,book,env=process.env){
 if(!edition?.id||edition.work_id!==book?.id)return {};
 const names={author:book.author,translator:editionTranslator(edition)};
 try{
   const {data,error}=await db.from("edition_member_credits")
     .select("edition_id,credit_role,credited_name,member_id,profile_source").eq("edition_id",edition.id);
   if(error)return {};
   const result={};
   const handles=centralProfiles(env)?await publicHandles(db,data.map(r=>r.member_id)):null;
   for(const row of data){
     const role=row.credit_role;
     if(row.edition_id!==edition.id||!Object.hasOwn(names,role)||!names[role]||
        row.credited_name!==names[role]||!row.member_id)continue;
     result[role]=handles?{member:row.member_id,handle:handles.get(row.member_id)??null}:{member:row.member_id,source:await publicSource(db,row.member_id,row.profile_source)};
   }
   return result;
 }catch{return {}}
}
