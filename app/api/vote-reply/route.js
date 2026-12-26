import {matchesReader} from "../../lib/readerReplies.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
import {sameVoter} from "../../lib/voteReturn.mjs";

export async function POST(request){
 const fail=(error,status,refresh=false)=>Response.json({error,refresh},{status});
 if(process.env.KEVSER_REPLY_VOTES!=="enabled"||previewSealsOnly(process.env))
   return fail("Bu ortamda yanıt oylaması kapalı.",403);
 const session=await auth();
 const {userId}=session;
 if(!userId)return fail("Oy vermek için giriş yapın.",401);
 if(!matchesReader(request.headers,session))return Response.json({error:"Oturum değişti. Sayfayı yenileyin."},{status:409});
 const body=await request.json().catch(()=>null);
 if(!sameVoter(userId,body))return fail("Oturum değişti. Sayfayı yenileyin.",409);
 const value=body.value;
 if(typeof body.reply_id!=="string"||(value!==undefined&&(!Number.isInteger(value)||!value||Math.abs(value)>100)))
   return fail("Yanıtı ve puanı kontrol edin.",400);
 const {data,error}=await classicDb().rpc("reply_vote",{
   p_member:userId,p_id:body.reply_id,p_value:value??null,p_expected:body.expected??null
 });
 if(!error)return Response.json(data,{headers:{"Cache-Control":"private, no-store"}});
 if(error.code==="P1102")return fail("Oy veya bakiye değişti. Yeni hesabı kontrol edin.",409,true);
 if(error.code==="P1103")return fail("Günlük puanınız yetersiz.",409);
 if(error.code==="P1101")return fail("Bu yanıt oylamaya kapalı.",409);
 return fail("Yanıt oyu kaydedilemedi.",409);
}
