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

export function creditedWorks(rows,catalog,hidden=[]){
 const result=new Map();
 for(const {credited_name,credit_role,classic_editions:e} of rows){
   if(!e||!validAnchor(e.book_id))continue;
   const book=catalog.find(b=>b.id===e.work_id);
   const key="w-"+e.book_id;
   if(!book||hidden.includes(key))continue;
   const author=credit_role==="author";
   if(!credited_name||credited_name!==(author?book.author:credit_role==="translator"?editionTranslator(e):null))continue;
   if(!result.has(key))result.set(key,{section:"works",key,title:book.title,body:book.author,editions:[]});
   result.get(key).editions.push({role:author?"Yazar":"Çevirmen",language:e.language,id:e.id,work:book.id});
 }
 return [...result.values()];
}

export async function profileWorks(db,catalog,{owner,handle,revision}){
 let hidden=[];
 if(!owner){
   const {data,error}=await db.from("suhuf_pages").select("member,tabs,hidden")
     .eq("handle",handle).eq("visible",true).eq("revision",revision).maybeSingle();
   if(error)throw Error("PROFILE_LOOKUP");
   if(!data?.member||!data.tabs.includes("works")||!Array.isArray(data.hidden))return [];
   owner=data.member;
   hidden=data.hidden;
 }
 const {data,error}=await db.from("edition_member_credits")
   .select("credit_role,credited_name,classic_editions!inner(id,work_id,book_id,language,is_original)")
   .eq("member_id",owner).order("edition_id");
 if(error)throw Error("CREDITS_LOOKUP");
 return creditedWorks(data,catalog,hidden);
}
