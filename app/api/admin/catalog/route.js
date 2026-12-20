import {auth} from "@clerk/nextjs/server";
import books from "../../../lib/klasikler.json";
import {studioCoverPaths} from "../../../lib/studioPlan.mjs";
import {classicDb,classicEditions} from "../../../lib/classicServer";

export async function GET(){
 const {userId}=await auth();
 if(process.env.VERCEL_ENV!=="preview"||!userId||userId!==process.env.ADMIN_USER_ID)
   return Response.json({error:"Erişim kapalı."},{status:403});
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
