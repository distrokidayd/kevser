import {previewSealsOnly} from "./sealPreview.mjs";
import {validAnchor} from "./readerLinks.mjs";
import {visible} from "./readerPage.mjs";

export function centralProfiles(env){
 return env.VERCEL_ENV==="preview" && env.KEVSER_SUHUF==="enabled" && !previewSealsOnly(env);
}

export async function publicHandles(db,members){
 const ids=[...new Set(members.filter(Boolean))],handles=new Map();
 for(let i=0;i<ids.length;i+=75){
   const batch=ids.slice(i,i+75);
   try{
     const {data,error}=await db.from("suhuf_pages").select("member,handle,visible")
       .eq("visible",true).in("member",batch);
     if(error)continue;
     for(const row of data||[])if(batch.includes(row.member)&&row.visible===true&&typeof row.handle==="string"&&/^[a-z0-9_]{3,32}$/.test(row.handle))handles.set(row.member,row.handle);
   }catch{ /* Missing profiles must not expose the legacy list. */ }
 }
 return handles;
}

export async function readerDestination(db,source){
 if(!validAnchor(source))return null;
 const {data:anchor,error}=await db.from("contributions").select("id,user_id,books!inner(slug)").eq("id",source).eq("status","active").maybeSingle();
 if(error||!anchor?.user_id||!(await visible(db,anchor.user_id,[anchor])).length)return null;
 const handle=(await publicHandles(db,[anchor.user_id])).get(anchor.user_id);
 return handle?"/@"+handle:null;
}

export async function socialProfileLinks(db,rows){
 const handles=await publicHandles(db,rows.filter(row=>row.kind==="member").map(row=>row.target));
 return rows.map(({handle:previous,...row})=>{
   const handle=row.kind==="member"&&handles.get(row.target);
   return handle?{...row,handle}:row;
 });
}
