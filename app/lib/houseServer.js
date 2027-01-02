import "server-only";
import {classicDb} from "./classicServer";
import {publisherState} from "./publisherState.mjs";
import {publishHouse,cleanHouse} from "./house.mjs";

export async function houses(id){
 if(id!==undefined&&!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id))return [];
 const db=classicDb();
 const result=[];
 let cursor;
 do{
   let query=db.from("publisher_pages").select("id,owner_id,live").not("live","is",null).order("id").limit(50);
   if(id)query=query.eq("id",id);
   if(cursor)query=query.gt("id",cursor);
   const {data,error}=await query;
   if(error)throw Error("Yayınevleri yüklenemedi.");
   if(!data.length)break;
   const profiles=await db.from("profiles").select("id,role,is_publisher").in("id",data.map(h=>h.owner_id));
   if(profiles.error)throw Error("Onaylar okunamadı.");
   const allowed=new Set(profiles.data.filter(p=>publisherState(p,null).approved).map(p=>p.id));
   for(const h of data){
     if(allowed.has(h.owner_id)||h.owner_id===process.env.ADMIN_USER_ID)
       result.push({id:h.id,...publishHouse(cleanHouse(h.live))});
   }
   if(id||data.length<50)break;
   cursor=data.at(-1).id;
 }while(cursor);
 return result.sort((a,b)=>a.name.localeCompare(b.name,"tr"));
}
