import {createHash,randomUUID} from "node:crypto";
import {matches} from "./publishMedia.mjs";
import {mediaKind} from "./localMedia.mjs";
import {mediaBucket} from "./readerMedia.mjs";
import {previewSealsOnly} from "./sealPreview.mjs";
export const replyMediaEnabled=env=>env.VERCEL_ENV==="preview"&&env.KEVSER_REPLY_MEDIA==="enabled"&&!previewSealsOnly(env);
export const validId=v=>typeof v==="string"&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(v);
export async function uploadReply(db,user,form,languages){
 const fail=(status,error)=>({status,error});
 if(!user)return fail(401,"Giriş yapın.");
 if(form.getAll("member").length!==1||form.get("member")!==user)return fail(409,"Oturum değişti. Yanıtı göndermeden önce sayfayı yenileyin.");
 const [main,root,request,title,summary,language,file]=["main","root","request","title","summary","language","file"].map(n=>form.get(n));
 const kind=mediaKind(file);
 if(!validId(main)||root!==null&&!validId(root)||!validId(request)||
 typeof title!=="string"||title.length>60||typeof summary!=="string"||summary.length>140||
 typeof language!=="string"||!Object.hasOwn(languages,language)||form.getAll("file").length!==1||
 !["video","audio"].includes(kind)||typeof file.arrayBuffer!=="function")return fail(400,"Yanıt alanlarını kontrol edin.");
 if(file.size>3*1024*1024)return fail(413,"Deneme sınırı 3 MiB.");
 const bytes=Buffer.from(await file.arrayBuffer());
 if(!matches(bytes,file.type))return fail(415,"Dosya biçimi doğrulanamadı.");
 const object=randomUUID(),bucket=db.storage.from(mediaBucket);
 const upload=await bucket.upload(object,bytes,{contentType:file.type,upsert:false});
 if(upload.error)return fail(503,"Dosya yüklenemedi.");
 const {error,data}=await db.rpc("attach_reader_media",{
   p_member:user,p_contribution:main,p_root:root,p_request:request,p_title:title.trim(),p_summary:summary.trim(),
   p_language:language,p_kind:kind,p_object:object,p_digest:createHash("sha256").update(bytes).digest("hex")
 });
 if(error){
   if(["P1001","P1003","22023","23514"].includes(error.code)){
     await bucket.remove([object]);
     return fail(403,"Bu yanıta dosya eklenemedi. Yetkinizi ve dosyayı kontrol edin.");
   }
   return fail(503,"Kayıt doğrulanamadı. Yanıtları kontrol edin.");
 }
 if(data.duplicate)await bucket.remove([object]);
 return {status:200,ok:true,thread_id:data.thread_id};
}
