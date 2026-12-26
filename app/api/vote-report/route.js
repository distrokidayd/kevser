import {matchesReader} from "../../lib/readerReplies.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";

function fail(status,error){return Response.json({success:false,error},{status});}
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
export async function POST(req){
  if(previewSealsOnly(process.env))return Response.json({ok:false,success:false,error:"Ortak önizlemede kayıt değiştirilemez."},{status:409});
  const session=await auth();
  const {userId}=session;
  if(!userId)return fail(401,"Giriş gerekli.");
  if(!matchesReader(req.headers,session))return fail(409,"Oturum değişti. Sayfayı yenileyin.");
  if(process.env.KEVSER_PUBLISHER_REVIEW!=="enabled")return fail(503,"Yayıncı oylaması bu ortamda henüz etkinleştirilmedi.");
  const body=await req.json().catch(()=>null);
  if(typeof body?.reportId!=="string"||!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(body.reportId)
    ||!["approve","reject"].includes(body.decision))return fail(400,"Şikâyet ve karar bilgilerini kontrol edin.");
  const {data,error}=await classicDb().rpc("review_contribution_report",{
    p_member:userId,p_report:body.reportId,p_decision:body.decision
  });
  if(!error)return Response.json({success:true,status:data});
  if(error.code==="P1301")return fail(403,"Onaylı yayıncı hesabı gerekli.");
  if(error.code==="P1302")return fail(409,"Bu kayıt artık oylamaya açık değil.");
  if(error.code==="P1303")return fail(409,"Bu şikâyet için oyunuz zaten kayıtlı.");
  if(error.code==="PGRST202")return fail(503,"Yayıncı oylaması bu ortamda henüz etkinleştirilmedi.");
  return fail(503,"Oy kaydı doğrulanamadı. Listeyi yenileyin.");
}
