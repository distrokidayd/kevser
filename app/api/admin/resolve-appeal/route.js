import {matchesReader} from "../../../lib/readerReplies.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../../lib/classicServer";

const fail=(status,error)=>Response.json({success:false,error},{status});
import {previewSealsOnly} from "../../../lib/sealPreview.mjs";
export async function POST(req){
  if(previewSealsOnly(process.env))return Response.json({ok:false,success:false,error:"Ortak önizlemede kayıt değiştirilemez."},{status:409});
  const session=await auth();
  const {userId}=session;
  if(!userId || userId!==process.env.ADMIN_USER_ID)return fail(403,"Yönetici erişimi gerekli.");
  if(!matchesReader(req.headers,session))return fail(409,"Oturum değişti. Sayfayı yenileyin.");
  if(process.env.KEVSER_PUBLISHER_REVIEW!=="enabled")return fail(503,"Karar kaydı henüz etkinleştirilmedi.");
  const body=await req.json().catch(()=>null);
  if(typeof body?.appealId!=="string" || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(body.appealId)
    || !["accept","reject"].includes(body.action))return fail(400,"İtiraz ve karar bilgilerini kontrol edin.");
  const {data,error}=await classicDb().rpc("resolve_contribution_appeal",{
    p_admin:userId,p_appeal:body.appealId,p_action:body.action
  });
  if(error?.code==="P1311")return fail(409,"Bu itiraz artık karara açık değil. Güncel listeyi kontrol edin.");
  if(error)return fail(503,"Karar doğrulanamadı. Listeyi yenileyin.");
  return Response.json({success:true,status:data});
}
