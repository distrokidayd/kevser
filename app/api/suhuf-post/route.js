import {ownsScope} from "../../lib/suhufMediaScope.mjs";
import {matchesReader} from "../../lib/readerReplies.mjs";
import {randomUUID} from "node:crypto";
import {matches} from "../../lib/publishMedia.mjs";
import {mediaKind} from "../../lib/localMedia.mjs";
import {mediaBucket} from "../../lib/readerMedia.mjs";
import {validId} from "../../lib/replyMedia.mjs";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
import {postInput,currentQuote} from "../../lib/suhufPosts.mjs";

export async function GET(req){
 const params=new URL(req.url).searchParams,id=params.get("id");
 const unavailable=()=>new Response(null,{status:404,headers:{"Cache-Control":"private, no-store"}});
 if(process.env.VERCEL_ENV!=="preview"||previewSealsOnly(process.env)||process.env.KEVSER_SUHUF!=="enabled"||!validId(id))return unavailable();
 let viewer=null;
 if(params.has("scope")){
   const session=await auth();
   if(!ownsScope(params,session))return unavailable();
   viewer=session.userId;
 }
 const db=classicDb();
 const {data,error}=await db.rpc("suhuf_attachment",{p_post:id,p_viewer:viewer});
 if(error||!validId(data))return unavailable();
 const signed=await db.storage.from(mediaBucket).createSignedUrl(data,120);
 if(!signed.data?.signedUrl)return unavailable();
 return new Response(null,{status:307,headers:{Location:signed.data.signedUrl,"Cache-Control":"private, no-store"}});
}

export async function POST(req){
 if(process.env.VERCEL_ENV!=="preview"||previewSealsOnly(process.env)||process.env.KEVSER_SUHUF!=="enabled"||
   req.headers.get("origin")!==new URL(req.url).origin)return Response.json({}, {status:403});
 const session=await auth();
 const {userId}=session;
 if(!userId)return Response.json({}, {status:401});
 const fail=(error,status=400)=>Response.json({error},{status});
 if(!matchesReader(req.headers,session))return fail("Oturum değişti. Suhuf sayfanızı yeniden açın.",409);
 if(Number(req.headers.get("content-length"))>4*1024*1024)return fail("Dosya çok büyük.",413);
 const multipart=req.headers.get("content-type")?.startsWith("multipart/form-data");
 const form=multipart?await req.formData().catch(()=>null):null;
 let input;
 try{input=form?JSON.parse(form.get("post")):await req.json()}catch{return fail("Gönderi okunamadı.")}
 if(input?.viewer!==userId)return fail("Oturum değişti. Sayfayı yenileyin.",409);
 const file=form?.get("file");
 const row=postInput(input);
 if(!row)return Response.json({}, {status:400});
 const id=input.key.slice(2),db=classicDb(),table=db.from("suhuf_posts");
 if(input.quoteId!=null){
   if(input.revision!==0||!validId(input.quoteId)||id===input.quoteId)return fail("Alıntılanacak gönderiyi kontrol edin.");
   const owner=await db.from("suhuf_pages").select("visible,tabs").eq("member",userId).maybeSingle();
   if(owner.error||!owner.data)return fail("Önce profilinizden Suhuf sayfanızı oluşturun.",409);
   if(row.published&&(!owner.data.visible||!owner.data.tabs.includes("posts")))return fail("Sayfanız veya Suhuf sekmeniz gizli. Taslak olarak kaydedebilirsiniz.",409);
   row.quoted_post=input.quoteId;
 }
 let previous=null;
 if(input.revision){
   const prior=await db.from("suhuf_posts").select("media_object").eq("id",id).eq("member",userId).eq("revision",input.revision).maybeSingle();
   if(!prior.data||prior.error)return fail("Gönderi değişti. Sayfayı yenileyin.",409);
   previous=prior.data.media_object;
 }
 const bucket=db.storage.from(mediaBucket);
 if(file){
   const kind=mediaKind(file);
   if(!kind||!file.arrayBuffer||form.getAll("file").length!==1)return fail("Desteklenmeyen dosya.");
   if(file.size>3*1024*1024)return fail("En fazla 3 MiB seçin.",413);
   const bytes=Buffer.from(await file.arrayBuffer());
   if(!matches(bytes,file.type))return fail("Dosya biçimi doğrulanamadı.",415);
   row.media_kind=kind;row.media_object=randomUUID();
   const upload=await bucket.upload(row.media_object,bytes,{contentType:file.type,upsert:false});
   if(upload.error)return fail("Dosya yüklenemedi.",503);
 }else if(input.removeMedia===true){
   row.media_kind=null;row.media_object=null;
 }
 const op=input.revision===0?table.insert({...row,id,member:userId}):
   table.update(row).eq("member",userId).eq("id",id).eq("revision",input.revision);
 const {error,data}=await op.select("revision,created_at,media_kind,quoted_post").maybeSingle();
 if(row.media_object&&(error?.code==="P1501"||error?.code==="23505"||error?.code==="23503"||(!data&&!error)))await bucket.remove([row.media_object]);
 if(error?.code==="P1501")return Response.json({unavailable:true,error:"Alıntıladığınız gönderi artık herkese açık değil."},{status:409});
 if(error||!data)return Response.json({error:"İşlem doğrulanamadı. Kayıtları yenileyip kontrol edin."},{status:409});
 if(previous&&Object.hasOwn(row,"media_object"))await bucket.remove([previous]).catch(()=>{});
 const quote=await currentQuote(db,data.quoted_post);
 return Response.json({revision:data.revision,added:data.created_at,media:data.media_kind,...quote});
}
