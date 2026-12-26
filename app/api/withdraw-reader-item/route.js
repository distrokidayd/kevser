import {matchesReader} from "../../lib/readerReplies.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";

export async function POST(request){
 const fail=(error,status)=>Response.json({error},{status});
 if(process.env.KEVSER_OWNER_REMOVAL!=="enabled"||previewSealsOnly(process.env))return fail("Bu ortamda silme kapalı.",403);
 const session=await auth();
 const {userId}=session;
 if(!userId)return fail("Giriş yapın.",401);
 if(!matchesReader(request.headers,session))return Response.json({error:"Oturum değişti. Sayfayı yenileyin."},{status:409});
 const body=await request.json().catch(()=>null);
 const uuid=v=>typeof v==="string"&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(v);
 if(body?.confirm!==true||!uuid(body.main)||
   !(body.kind==="main"&&body.reply===null||body.kind==="reply"&&uuid(body.reply)))return fail("Silme onayı eksik.",400);
 const {data,error}=await classicDb().rpc("withdraw_reader_item",{p_member:userId,p_main:body.main,p_reply:body.reply,p_confirm:true});
 if(error||data!==true)return fail("Yalnız kendi etkin ve henüz baskıya girmemiş içeriğinizi silebilirsiniz.",409);
 return Response.json({ok:true});
}
