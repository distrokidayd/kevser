import {matchesReader} from "../../lib/readerReplies.mjs";
import {sameReviewMember} from "../../lib/reportReview.mjs";
import {classicDb} from "../../lib/classicServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
import {readerMedia,reportMedia} from "../../lib/readerMedia.mjs";
import {auth} from "@clerk/nextjs/server";
import {publishMedia} from "../../lib/publishMedia.mjs";

export async function POST(req){
  if(process.env.VERCEL_ENV!=="preview"||previewSealsOnly(process.env))
    return Response.json({error:"Paylaşım yalnız ayrı test ortamında açık."},{status:409});
  if(req.headers.get("x-kevser-media")!=="publish"||req.headers.get("origin")!==new URL(req.url).origin)
    return Response.json({error:"İstek doğrulanamadı."},{status:400});
  const session=await auth();
  const {userId}=session;
  if(!userId)return Response.json({error:"Oturum açın."},{status:401});
  if(!matchesReader(req.headers,session))return Response.json({ok:false,error:"Oturum değişti. Gönderim yapılmadı. Sayfayı yenileyin."},{status:409});
  if(Number(req.headers.get("content-length"))>4*1024*1024)
    return Response.json({error:"Dosya çok büyük."},{status:413});
  const form=await req.formData().catch(()=>null);
  if(!form)return Response.json({error:"Dosya okunamadı."},{status:400});
  try{
    const {status,...body}=await publishMedia(classicDb(),userId,form);
    return Response.json(body,{status});
  }catch{
    return Response.json({error:"Gönderim doğrulanamadı. Katkılar listesini kontrol edin."},{status:503});
  }
}

export async function GET(req){
  const headers={"Cache-Control":"private, no-store"};
  if(process.env.VERCEL_ENV!=="preview"||previewSealsOnly(process.env))
    return new Response(null,{status:404,headers});
  try{
    const query=new URL(req.url).searchParams;
    const reviewer=query.has("report")?(await auth()).userId:null;
    if(query.has("report")&&!sameReviewMember(req,reviewer))return new Response(null,{status:404,headers});
    const file=query.has("report")
      ?await reportMedia(classicDb(),query.get("report"),reviewer,process.env)
      :await readerMedia(classicDb(),query.get("book"),query.get("id"),query.get("edition"));
    return file?Response.json(file,{headers}):new Response(null,{status:404,headers});
  }catch{
    return new Response(null,{status:503,headers});
  }
}
