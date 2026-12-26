import {matchesReader} from "../../lib/readerReplies.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";

export async function POST(request){
 const fail=(error,status,refresh=false)=>Response.json({ok:false,error,refresh},{status});
 if(process.env.KEVSER_REPLY_AUTHOR!=="enabled"||previewSealsOnly(process.env))
   return fail("Bu ortamda yanıt gönderimi kapalı.",409);
 const session=await auth();
 const {userId}=session;
 if(!userId)return fail("Giriş yapın.",401);
 if(!matchesReader(request.headers,session))return fail("Oturum değişti. Yanıt dizisini yeniden açın.",409,true);
 const data=await request.json().catch(()=>null);
 const validId=value=>typeof value==="string"&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
 if(!validId(data?.id)||!Array.isArray(data.choices)||!data.choices.length||
   !data.choices.every(r=>validId(r?.id)&&typeof r.selected==="boolean"&&Number.isInteger(r.revision)&&
     r.revision>=0&&r.revision<=2147483647))return fail("Yanıt bilgilerini kontrol edin.",400);
 const {error}=await classicDb().rpc("nominate_series",{p_member:userId,p_root:data.id,
   p_choices:data.choices.map(({id,revision,selected})=>({id,revision,selected}))});
 if(error?.code==="P1001")return fail("Yalnızca ana katkının sahibi, baskıdan önce öneri yapabilir.",403);
 if(error?.code==="P1002")return fail("Yanıt dizisi değişti. Diziyi yenileyip seçimlerinizi kontrol edin.",409,true);
 if(error)return fail("İşlem tamamlanamadı.",409);
 return Response.json({ok:true});
}
