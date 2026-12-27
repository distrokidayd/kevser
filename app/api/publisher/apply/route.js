import {profileReadMatches} from "../../../lib/previewKey.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../../lib/classicServer";
import {voiceType,maxVoice} from "../../../lib/voice.mjs";
function fail(status,error){return Response.json({success:false,error},{status})}
import {previewSealsOnly} from "../../../lib/sealPreview.mjs";
export async function POST(req){
  if(previewSealsOnly(process.env))return Response.json({ok:false,success:false,error:"Ortak önizlemede kayıt değiştirilemez."},{status:409});
 const {userId,sessionId}=await auth();
 if(!userId)return fail(401,"Oturum açmalısınız.");
 if(!profileReadMatches({userId,sessionId},req.headers))return fail(409,"Oturum değişti. Sayfayı yenileyin.");
 if(process.env.KEVSER_PUBLISHER_APPLY!=="enabled")return fail(503,"Başvurular henüz açılmadı.");
 if(Number(req.headers.get("content-length"))>4000000)return fail(413,"Başvuru çok büyük.");
 const parts=await req.formData().catch(()=>null);
 if(parts?.get("accepted")!=="yes")return fail(400,"Sözleşmeyi inceleyin.");
 const form={};
 for(const key of ["fullName","email","phone","website","experience","socialLinks","reason","agreement"]){
   let value=parts.get(key)??"";
   if(key==="agreement"&&parts.has("agreementJson")){
     const encoded=parts.get("agreementJson");
     if(typeof encoded!=="string")return fail(400,"Sözleşme metnini kontrol edin.");
     try{value=JSON.parse(encoded)}catch{return fail(400,"Sözleşme metnini kontrol edin.")}
   }
   if(typeof value!=="string"||value.length>(key==="agreement"?60000:3000))return fail(400,"Form alanlarını kontrol edin.");
   form[key]=key==="agreement"?value:value.trim();
 }
 if(!form.fullName||!form.reason||!form.agreement.trim()||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email))return fail(400,"Başvuru bilgileri eksik.");
 const voice=parts.get("voice");
 if(!voice?.size||voice.size>maxVoice)return fail(400,"En fazla 3 MB ses kaydı seçin.");
 const bytes=Buffer.from(await voice.arrayBuffer());
 const mime=voiceType(bytes,voice.type);
 if(!mime)return fail(400,"Ses dosyası tanınamadı.");
 const {data,error}=await classicDb().rpc("kevser_submit_publisher",{member:userId,form,audio:bytes.toString("base64"),mime});
 if(error||!data)return fail(503,"Başvuru kaydedilemedi. Lütfen yeniden deneyin.");
 if(data==="changed")return Response.json({success:false,code:"AGREEMENT_CHANGED",error:"Sözleşme değişti. Güncel metni inceleyin."},{status:409});
 if(data!=="submitted")return fail(409,"Profilinizi ve başvuru durumunu yenileyin.");
 return Response.json({success:true});
}
