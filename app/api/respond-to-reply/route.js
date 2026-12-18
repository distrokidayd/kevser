import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";

export async function POST(request){
 const fail=(error,status)=>Response.json({ok:false,error},{status});
 if(process.env.KEVSER_REPLY_AUTHOR!=="enabled"||previewSealsOnly(process.env))
   return fail("Bu ortamda yanıt gönderimi kapalı.",409);
 const {userId}=await auth();
 if(!userId)return fail("Giriş yapın.",401);
 const data=await request.json().catch(()=>null);
 if(typeof data?.id!=="string"||typeof data.answer!=="string"||typeof data.nominate!=="boolean"||
   !Number.isSafeInteger(data.revision)||data.revision<0)return fail("Yanıt bilgilerini kontrol edin.",400);
 const {error}=await classicDb().rpc("respond_to_reply",{p_member:userId,p_reply:data.id,
   p_answer:data.answer.trim(),p_nominate:data.nominate,p_revision:data.revision});
 if(error?.code==="P1001")return fail("Bu işlem için katkının sahibi ve kitabın mühürlü okuru olmalısınız.",403);
 if(error?.code==="P1002")return fail("Yanıt değişti. Metninizi kopyalayıp sayfayı yenileyin.",409);
 if(error)return fail("İşlem tamamlanamadı.",409);
 return Response.json({ok:true});
}
