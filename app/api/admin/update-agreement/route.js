import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../../lib/classicServer";
const fail=(status,error)=>Response.json({success:false,error},{status});
import {publisherReviewAccess} from "../../../lib/reportReview.mjs";
async function access(req){
 const {userId,sessionId}=await auth();
 const status=publisherReviewAccess(req,userId,process.env.ADMIN_USER_ID,previewSealsOnly(process.env),sessionId);
 return status===200?null:fail(status,status===409?"Oturum değişti. Sayfayı yenileyin.":"Yönetici erişimi gerekiyor.");
}
export async function GET(req){
 const denied=await access(req);
 if(denied)return denied;
 const {data,error}=await classicDb().from("platform_settings").select("value").eq("key","publisher_agreement").maybeSingle();
 if(error)return fail(503,"Sözleşme alınamadı.");
 return Response.json({agreementText:data?.value??"",enabled:process.env.KEVSER_PUBLISHER_AGREEMENT==="enabled"},
   {headers:{"Cache-Control":"private, no-store"}});
}
import {previewSealsOnly} from "../../../lib/sealPreview.mjs";
export async function POST(req){
  if(previewSealsOnly(process.env))return Response.json({ok:false,success:false,error:"Ortak önizlemede kayıt değiştirilemez."},{status:409});
 const denied=await access(req);
 if(denied)return denied;
 if(process.env.KEVSER_PUBLISHER_AGREEMENT!=="enabled")return fail(503,"Sözleşme değişiklikleri kapalı.");
 const body=await req.json().catch(()=>null);
 if(typeof body?.previous!=="string"||typeof body.agreementText!=="string"||!body.agreementText.trim()||body.agreementText.length>60000)
   return fail(400,"Sözleşme metnini kontrol edin.");
 const agreementText=body.agreementText.trim();
 const {data,error}=await classicDb().rpc("kevser_change_agreement",{p_previous:body.previous,p_text:agreementText});
 if(error)return fail(503,"Sözleşme kaydedilemedi.");
 if(data!==true)return fail(409,"Sözleşme başka bir oturumda değişti. Taslağınızı indirip sayfayı yenileyin.");
 return Response.json({success:true,agreementText});
}
