import {auth} from "@clerk/nextjs/server";
import {classicDb} from "./classicServer";
import {previewSealsOnly} from "./sealPreview.mjs";

export async function joinDiscussion(request,reply) {
  if(previewSealsOnly(process.env))return Response.json({ok:false,error:"Önizlemede yanıt gönderimi kapalı."},{status:409});
  const {userId}=await auth();
  if(!userId)return Response.json({error:"Yanıt vermek için giriş yapın."},{status:401});
  const body=await request.json().catch(()=>null);
  const content=typeof body?.content==="string"?body.content.trim():"";
  if(!body || (!body.contribution_id && !body.thread_id) || (reply && (!content || content.length>5000))){
    return Response.json({error:"Başlığı ve yanıt metnini kontrol edin."},{status:400});
  }
  const {data,error}=await classicDb().rpc("join_book_discussion",{
    p_member:userId,p_contribution:body.contribution_id??null,p_thread:body.thread_id??null,
    p_content:reply?content:null,p_request:body.request_id??null
  });
  if(error?.code==="P1001")return Response.json({error:"Etkin bir katkıya yanıt vermek için bu kitabı mühür koduyla hesabınıza ekleyin."},{status:403});
  if(error)return Response.json({error:"İşlem tamamlanamadı. Tekrar deneyin."},{status:409});
  return Response.json({ok:true,thread_id:data});
}
