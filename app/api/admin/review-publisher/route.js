import {publisherReviewAccess} from "../../../lib/reportReview.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../../lib/classicServer";
import {acceptance} from "../../../lib/acceptance.mjs";
function fail(status,error){return Response.json({success:false,error},{status})}
import {previewSealsOnly} from "../../../lib/sealPreview.mjs";
export async function POST(req){
  if(previewSealsOnly(process.env))return Response.json({ok:false,success:false,error:"Ortak önizlemede kayıt değiştirilemez."},{status:409});
  const {userId,sessionId}=await auth();
  const status=publisherReviewAccess(req,userId,process.env.ADMIN_USER_ID,previewSealsOnly(process.env),sessionId);
  if(status!==200)return Response.json({success:false,error:status===409?"Oturum değişti. Sayfayı yenileyin.":"Yönetici erişimi gerekiyor."},{status,headers:{"Cache-Control":"private, no-store"}});
  const body=await req.json().catch(()=>null);
  const action=body?.action??body?.decision;
  const note=body?.adminNote??"";
  if(!["approve","reject"].includes(action)||typeof body.applicationId!=="string"||
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(body.applicationId)||
    typeof note!=="string"||note.length>500)return fail(400,"Başvuru veya karar geçersiz.");
  if(process.env.KEVSER_PUBLISHER_REVIEW!=="enabled")return fail(503,"Gerçek başvurular için karar işlemi henüz açılmadı.");
  if(body.reviewed!==true)return fail(400,"Önce sözleşmeyi ve kaydı inceleyin.");
  const db=classicDb();
  const proof=await db.from("publisher_acceptances").select("agreement_text,accepted_at,audio_type,audio_bytes")
    .eq("application_id",body.applicationId).maybeSingle();
  if(proof.error)return fail(503,"Kayıt kontrol edilemedi.");
  if(!acceptance(proof.data))return fail(409,"Sözleşme veya ses kaydı geçersiz.");
  const {data,error}=await db.rpc("kevser_review_application",{
    p_application:body.applicationId,p_admin:userId,p_action:action,p_note:note.trim()
  });
  if(error)return fail(503,"Karar kaydedilemedi. Başvuruları yenileyin.");
  if(!["approved","rejected"].includes(data))return fail(409,"Başvuru artık işleme uygun değil. Listeyi yenileyin.");
  return Response.json({success:true,status:data});
}
