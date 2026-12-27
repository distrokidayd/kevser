import {publisherReviewAccess} from "../../../lib/reportReview.mjs";
import {previewSealsOnly} from "../../../lib/sealPreview.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../../lib/classicServer";
import {acceptance} from "../../../lib/acceptance.mjs";

const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
function fail(status,error){return Response.json({error},{status,headers})}
export async function GET(request){
 const {userId,sessionId}=await auth();
  const status=publisherReviewAccess(request,userId,process.env.ADMIN_USER_ID,previewSealsOnly(process.env),sessionId);
  if(status!==200)return Response.json({success:false,error:status===409?"Oturum değişti. Sayfayı yenileyin.":"Yönetici erişimi gerekiyor."},{status,headers:{"Cache-Control":"private, no-store"}});
 if(process.env.KEVSER_PUBLISHER_REVIEW!=="enabled")return fail(503,"Gerçek başvuruları inceleme henüz açılmadı.");
 const id=new URL(request.url).searchParams.get("id");
 if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id||""))return fail(400,"Başvuru numarası geçersiz.");
 const {data,error}=await classicDb().from("publisher_acceptances")
   .select("agreement_text,accepted_at,audio_type,audio_bytes").eq("application_id",id).maybeSingle();
 if(error)return fail(503,"Kayıt alınamadı.");
 const record=acceptance(data);
 if(!record)return fail(409,"Sözleşme veya ses kaydı eksik ya da geçersiz.");
 return Response.json(record,{headers});
}
