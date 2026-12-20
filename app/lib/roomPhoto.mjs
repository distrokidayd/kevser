import {randomUUID,createHash} from "node:crypto";
import {validId} from "./replyMedia.mjs";
import {mediaBucket} from "./readerMedia.mjs";
import {matches} from "./publishMedia.mjs";
import {roomScoreWarning} from "./roomPrivacy.mjs";

export async function prepareRoomPhoto(db,member,request,photo){
 const prior=await db.from("book_room_posts").select("image_object")
   .eq("member",member).eq("request_id",request).maybeSingle();
 if(prior.error)return {error:"Önceki gönderim doğrulanamadı. Tekrar deneyin.",status:503};
 if(prior.data&&!validId(prior.data.image_object))return {error:"Gönderi içeriği değişti.",status:409};
 if(!prior.data){
   const score=await db.rpc("reader_profile_score",{p_member:member});
   const warning=roomScoreWarning("event",score.error?null:score.data);
   if(warning)return {error:warning,refreshScore:true,status:403};
 }
 const bytes=Buffer.from(await photo.arrayBuffer());
 if(!matches(bytes,photo.type))return {error:"Görsel biçimi doğrulanamadı.",status:415};
 const digest=createHash("sha256").update(bytes).digest("hex");
 // The database still verifies the entire request, including the image digest.
 if(prior.data)return {object:prior.data.image_object,digest};
 const bucket=db.storage.from(mediaBucket),object=randomUUID();
 const upload=await bucket.upload(object,bytes,{contentType:photo.type,upsert:false});
 if(upload.error)return {error:"Görsel yüklenemedi.",status:503};
 return {bucket,object,digest};
}

export async function releaseRoomPhoto(prepared,data,error){
 if(!prepared?.bucket)return;
 if(data?.duplicate===true||["P1401","P1402","P1403","P1404","22023","23514","22007","22008"].includes(error?.code))
   await prepared.bucket.remove([prepared.object]);
}
