import {eventPreview} from "../../lib/roomHistory.mjs";
import {matchesReader} from "../../lib/readerReplies.mjs";
import {validEventInstant} from "../../lib/eventTime.mjs";
import {roomFeed} from "../../lib/roomPrivacy.mjs";
import {prepareRoomPhoto,releaseRoomPhoto} from "../../lib/roomPhoto.mjs";
import {validId} from "../../lib/replyMedia.mjs";
import {mediaBucket} from "../../lib/readerMedia.mjs";
import {mediaKind} from "../../lib/localMedia.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {roomsEnabled} from "../../lib/readerFeatures.mjs";
const enabled=()=>roomsEnabled(process.env);
const json=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
function params(input,user){
 const {book,kind,event}=input;
 if(typeof book!=="string"||!book||!["chat","event","answer"].includes(kind))return null;
 if(kind==="answer"&&!validId(event))return null;
 return {p_slug:book,p_kind:kind,p_member:user||null,p_event:kind==="answer"?event:null};
}
export async function GET(req){
 if(!enabled())return json({offline:true,items:[]});
 const input=Object.fromEntries(new URL(req.url).searchParams);
 if(input.image){
   if(!validId(input.image)||!input.book)return new Response(null,{status:404});
   const db=classicDb();
   const {data}=await db.from("book_room_posts").select("image_object,books!inner(slug)")
     .eq("id",input.image).eq("kind","event").eq("books.slug",input.book).maybeSingle();
   if(!validId(data?.image_object))return new Response(null,{status:404});
   const signed=await db.storage.from(mediaBucket).createSignedUrl(data.image_object,120);
   if(!signed.data?.signedUrl)return new Response(null,{status:404});
   return new Response(null,{status:307,headers:{Location:signed.data.signedUrl,"Cache-Control":"private, no-store"}});
 }
 const session=await auth();
 if(!matchesReader(req.headers,session))return json({sessionChanged:true},409);
 const args=params(input,session.userId);
 if(input.before&&!validId(input.before))return json({},400);
 if(!args||input.anchor&&(!validId(input.anchor)||input.before))return json({},400);
 if(args.p_kind==="answer"){
   // An empty reply page alone cannot distinguish a deleted event from a new one.
   const parent=await classicDb().from("book_room_posts").select("id,books!inner(slug)")
     .eq("id",args.p_event).eq("kind","event").eq("books.slug",args.p_slug).maybeSingle();
   if(parent.error)return json({},503);
   if(!parent.data)return json({},404);
 }
 const {data,error}=input.anchor?await classicDb().rpc("room_at_post",{...args,p_anchor:input.anchor}):await classicDb().rpc("room_page",{...args,p_before:input.before||null});
 if(error)return json({},503);
 const feed=await roomFeed(data,args.p_member,process.env.KEVSER_SUHUF==="enabled"?classicDb():null);
 return json(input.anchor?{...feed,held:data.held}:feed);
}
export async function POST(req){
 if(!enabled()||req.headers.get("origin")!==new URL(req.url).origin)return json({},403);
 const session=await auth();
 if(!matchesReader(req.headers,session))return json({sessionChanged:true},409);
 const {userId}=session;
 if(!userId)return json({},401);
 if(Number(req.headers.get("content-length"))>4*1024*1024)return json({error:"Dosya çok büyük."},413);
 const multipart=req.headers.get("content-type")?.startsWith("multipart/form-data");
 const fields=multipart?await req.formData().catch(()=>null):null;
 const input=fields?Object.fromEntries(fields):await req.json().catch(()=>null);
 if(input?.member!==userId)return json({error:"Oturum değişti. Sayfayı yenileyin."},409);
 const args=params(input||{},userId);
 if(!validId(input.request))return json({error:"Sayfayı yenileyip tekrar deneyin."},400);
 if(!args||typeof input.body!=="string"||!input.body.trim())return json({},400);
 if(input.kind==="event"){
   if(typeof input.title!=="string"||!input.title.trim())return json({},400);
   if(input.link){
     if(typeof input.link!=="string"||!eventPreview(input).destination)return json({error:"Kullanıcı bilgisi içermeyen geçerli bir HTTPS bağlantısı girin."},400);
     input.link=input.link.trim();
   }
   if(input.start!=null&&input.start!==""&&!validEventInstant(input.start))return json({error:"Etkinlik zamanı geçersiz."},400);
   Object.assign(args,{p_title:input.title,p_start:input.start||null,p_venue:input.venue||null,p_link:input.link||null});
 }
 const db=classicDb();
 let prepared;
 if(input.photo!=null){
   const photo=input.photo;
   if(input.kind!=="event"||!photo.size||typeof photo.arrayBuffer!=="function"||mediaKind(photo)!=="image"||!fields||fields.getAll("photo").length!==1)
     return json({error:"JPEG, PNG veya WebP seçin."},400);
   if(photo.size>3*1024*1024)return json({error:"Görsel 3 MiB sınırını aşıyor."},413);
   prepared=await prepareRoomPhoto(db,userId,input.request,photo);
   if(prepared.error)return json({error:prepared.error,refreshScore:prepared.refreshScore},prepared.status);
 }
 const {data,error}=await db.rpc("post_room_once",{...args,p_body:input.body,p_request:input.request,
   p_image:prepared?.object||null,p_digest:prepared?.digest||null});
 await releaseRoomPhoto(prepared,data,error);
 if(error)return json({refreshScore:error.code==="P1402",error:error.code==="P1402"?"En az 400 profil puanı gerekiyor.":"Gönderi kaydedilemedi."},409);
 if(!validId(data?.id))return json({error:"Gönderim doğrulanamadı. Listeyi kontrol edin."},503);
 return json({ok:true});
}
