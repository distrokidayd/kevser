import {matchesReader} from "../../lib/readerReplies.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {languageNames} from "../../lib/classicLabels";
import {replyMediaEnabled,uploadReply,validId} from "../../lib/replyMedia.mjs";
import {mediaBucket} from "../../lib/readerMedia.mjs";
export async function POST(req){
 if(!replyMediaEnabled(process.env))return Response.json({error:"Deneme depolaması kapalı."},{status:409});
 if(req.headers.get("origin")!==new URL(req.url).origin||req.headers.get("x-kevser-media")!=="reply")
   return Response.json({error:"İstek doğrulanamadı."},{status:403});
 const session=await auth();
  const {userId}=session;
 if(!userId)return Response.json({error:"Oturum açın."},{status:401});
  if(!matchesReader(req.headers,session))return Response.json({ok:false,error:"Oturum değişti. Gönderim yapılmadı. Sayfayı yenileyin."},{status:409});
 if(Number(req.headers.get("content-length"))>4*1024*1024)return Response.json({error:"Dosya çok büyük."},{status:413});
 try{
   const {status,...body}=await uploadReply(classicDb(),userId,await req.formData(),languageNames);
   return Response.json(body,{status});
 }catch{return Response.json({error:"Gönderim doğrulanamadı."},{status:503})}
}
export async function GET(req){
 const id=new URL(req.url).searchParams.get("id");
 const headers={"Cache-Control":"private, no-store"};
 const missing=()=>new Response(null,{status:404,headers});
 if(!validId(id)||!replyMediaEnabled(process.env))return missing();
 const db=classicDb();
 const {data,error}=await db.rpc("active_reply_media",{p_id:id}).maybeSingle();
 if(error||!validId(data?.object_id))return missing();
 const signed=await db.storage.from(mediaBucket).createSignedUrl(data.object_id,120);
 if(!signed.data?.signedUrl)return missing();
 return new Response(null,{status:307,headers:{...headers,Location:signed.data.signedUrl}});
}
