import {auth} from "@clerk/nextjs/server";
import {classicEditions} from "../../../lib/classicServer";

export async function GET(){
 const {userId}=await auth();
 if(process.env.VERCEL_ENV!=="preview"||!userId||userId!==process.env.ADMIN_USER_ID)
   return Response.json({error:"Erişim kapalı."},{status:403});
 try{
   const editions=await classicEditions();
   return Response.json({member:userId,editions},{headers:{"Cache-Control":"private, no-store"}});
 }catch{return Response.json({error:"Baskılar yüklenemedi."},{status:503})}
}
