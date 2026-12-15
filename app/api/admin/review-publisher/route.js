import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../../lib/classicServer";
function fail(status,error){return Response.json({success:false,error},{status})}
export async function POST(req){
  const {userId}=await auth();
  if(!userId||userId!==process.env.ADMIN_USER_ID)return fail(403,"Yönetici erişimi gerekiyor.");
  const body=await req.json().catch(()=>null);
  const action=body?.action??body?.decision;
  const note=body?.adminNote??"";
  if(!["approve","reject"].includes(action)||typeof body.applicationId!=="string"||
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(body.applicationId)||
    typeof note!=="string"||note.length>500)return fail(400,"Başvuru veya karar geçersiz.");
  if(process.env.KEVSER_PUBLISHER_REVIEW!=="enabled")return fail(503,"Gerçek başvurular için karar işlemi henüz açılmadı.");
  const {data,error}=await classicDb().rpc("kevser_review_application",{
    p_application:body.applicationId,p_admin:userId,p_action:action,p_note:note.trim()
  });
  if(error)return fail(503,"Karar kaydedilemedi. Başvuruları yenileyin.");
  if(!["approved","rejected"].includes(data))return fail(409,"Başvuru artık işleme uygun değil. Listeyi yenileyin.");
  return Response.json({success:true,status:data});
}
