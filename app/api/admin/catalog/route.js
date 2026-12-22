import {auth} from "@clerk/nextjs/server";
import books from "../../../lib/klasikler.json";
import {studioCoverPaths} from "../../../lib/studioPlan.mjs";
import {classicDb,classicEditions} from "../../../lib/classicServer";

import {catalogAccess} from "../../../lib/sealPreview.mjs";
const headers={"Cache-Control":"private, no-store"};
export async function HEAD(request){
 const allowed=catalogAccess(process.env,await auth(),request.headers);
 return new Response(null,{status:allowed?204:403,headers});
}

export async function GET(request){
 const session=await auth();
 if(!catalogAccess(process.env,session,request.headers))
   return Response.json({error:"Erişim kapalı."},{status:403,headers});
 const {userId}=session;
 try{
   const editions=await classicEditions();
   let covers=new Map();
   try{
     const {data,error}=await classicDb().from("classic_editions")
       .select("id,work_id,language,source_kind,source_ref,price_kurus")
       .eq("source_kind","catalog").eq("price_kurus",0);
     if(!error)covers=studioCoverPaths(books,data);
   }catch{/* The local draft editor also works without the studio shelf. */}
   const rows=editions.map(row=>({...row,studioCover:covers.get(row.id)}));
   return Response.json({member:userId,editions:rows},{headers:{"Cache-Control":"private, no-store"}});
 }catch{return Response.json({error:"Baskılar yüklenemedi."},{status:503})}
}
