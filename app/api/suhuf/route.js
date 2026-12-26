import {mediaScope,ownsScope} from "../../lib/suhufMediaScope.mjs";
import {matchesReader} from "../../lib/readerReplies.mjs";
import {profileWorks} from "../../lib/editionMembers.mjs";
import catalog from "../../lib/klasikler.json";
import {publicSuhufPage,shelfCards} from "../../lib/suhufPosts.mjs";
import {randomUUID} from "node:crypto";
import {matches} from "../../lib/publishMedia.mjs";
import {mediaBucket} from "../../lib/readerMedia.mjs";
const slots=["avatar","cover","wallpaper"];
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
import {pageInput} from "../../lib/suhuf.mjs";
const enabled=()=>process.env.VERCEL_ENV==="preview"&&process.env.KEVSER_SUHUF==="enabled"&&!previewSealsOnly(process.env);
const json=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(req){
 const params=new URL(req.url).searchParams,handle=params.get("handle"),asset=params.get("asset");
 if(!enabled())return handle===null?json({offline:true}):json({},404);
 const db=classicDb();
 const credits=process.env.KEVSER_EDITION_CREDITS==="enabled";
 if(asset!==null){
   const unavailable=()=>new Response(null,{status:404,headers:{"Cache-Control":"no-store"}});
   if(!slots.includes(asset))return unavailable();
   const lookup=db.from("suhuf_pages").select(asset);
   if(handle===null){
     const {userId,sessionId}=await auth();
     if(!ownsScope(params,{userId,sessionId}))return unavailable();
     lookup.eq("member",userId);
   }else lookup.eq("handle",handle).eq("visible",true);
   const {data}=await lookup.maybeSingle();
   if(!data?.[asset])return unavailable();
   const result=await db.storage.from(mediaBucket).createSignedUrl(data[asset],90);
   if(!result.data?.signedUrl)return unavailable();
   return new Response(null,{status:307,headers:{Location:result.data.signedUrl,"Cache-Control":"private, no-store"}});
 }
 if(handle!==null){
   if(!/^[a-z0-9_]{3,32}$/.test(handle))return json({},404);
   const {data,error}=await db.rpc("suhuf_view",{p_handle:handle});
   if(error)return json({},503);
   const page=publicSuhufPage(data,handle);
   if(credits&&page?.tabs.includes("works")){
     try{page.items.push(...await profileWorks(db,catalog,{handle,revision:page.revision}))}
     catch{return json({},503)}
   }
   return page?json(page):json({},404);
 }
 const {userId,sessionId}=await auth();
 if(!userId)return json({},401);
 if(!matchesReader(req.headers,{userId,sessionId}))return json({error:"Oturum değişti. Sayfayı yenileyin."},409);
 const [{data:p,error},items,posts,imports]=await Promise.all([db.from("suhuf_pages").select("*").eq("member",userId).maybeSingle(),db.rpc("suhuf_items",{p_member:userId}),db.rpc("suhuf_post_list",{p_member:userId,p_owner:true}),db.rpc("suhuf_import_list",{p_member:userId,p_owner:true})]);
 if(error||items.error||posts.error||imports.error)return json({},503);
 let works=[];
 if(credits&&p){
   try{works=await profileWorks(db,catalog,{owner:userId})}
   catch{return json({},503)}
 }
 return json({viewer:userId,scope:mediaScope({userId,sessionId}),page:p?{handle:p.handle,font:p.font,motion:p.motion,tint:p.tint,avatar:!!p.avatar,cover:!!p.cover,wallpaper:!!p.wallpaper,name:p.display_name,theme:p.theme,two:p.two_columns,tabs:p.tabs,hidden:p.hidden,bio:p.bio,visible:p.visible,revision:p.revision}:null,items:[...imports.data,...posts.data,...shelfCards(items.data),...works]});
}
export async function POST(req){
 if(!enabled()||req.headers.get("origin")!==new URL(req.url).origin)return json({},403);
 const {userId,sessionId}=await auth();
 if(!userId)return json({},401);
 if(!matchesReader(req.headers,{userId,sessionId}))return json({error:"Oturum değişti. Sayfayı yenileyin."},409);
 if(Number(req.headers.get("content-length"))>4*1024*1024)return json({error:"Dosyalar çok büyük."},413);
 const form=req.headers.get("content-type")?.startsWith("multipart/form-data")?await req.formData().catch(()=>null):null;
 let input;
 try{input=form?JSON.parse(form.get("profile")):await req.json()}catch{return json({},400)}
 if(input?.viewer!==userId)return json({error:"Oturum değişti. Sayfayı yenileyin."},409);
 const row=pageInput(input);
 if(!row)return json({},400);
 const db=classicDb(),table=db.from("suhuf_pages");
 const pending=[];
 for(const slot of slots){
   const file=form?.get(slot);
   if(!file){if(input[slot]===false)row[slot]=null;continue}
   if(file.type!=="image/jpeg"||file.size>1048576||!file.arrayBuffer)return json({error:"Görsel başına en fazla 1 MiB."},413);
   const bytes=Buffer.from(await file.arrayBuffer());
   if(!matches(bytes,file.type))return json({error:"Görsel okunamadı."},415);
   pending.push({slot,bytes});
 }
 const bucket=db.storage.from(mediaBucket),created=[];
 const prior=await db.from("suhuf_pages").select("revision,cover,avatar,wallpaper").eq("member",userId).maybeSingle();
 if(prior.error||(prior.data?.revision??0)!==input.revision)return json({error:"Ayarlar değişti. Sayfayı yenileyin."},409);
 for(const {slot,bytes} of pending){
   const id=randomUUID();
   const upload=await bucket.upload(id,bytes,{contentType:"image/jpeg",upsert:false});
   if(upload.error){
     if(created.length)await bucket.remove(created);
     return json({error:"Görsel yüklenemedi."},503);
   }
   row[slot]=id;created.push(id);
 }
 const op=input.revision===0?table.insert({...row,member:userId}):table.update(row).eq("member",userId).eq("revision",input.revision).eq("handle",row.handle);
 const {data,error}=await op.select("revision").maybeSingle();
 if(created.length&&(error?.code==="23505"||(!error&&!data)))await bucket.remove(created);
 if(error?.code==="23505")return json({error:"Bu kullanıcı adı veya hesap zaten kayıtlı."},409);
 if(error||!data)return json({error:"Kaydedilemedi. Sayfayı yenileyip tekrar deneyin."},409);
 const old=slots.filter(slot=>Object.hasOwn(row,slot)&&prior.data?.[slot]).map(slot=>prior.data[slot]);
 if(old.length)await bucket.remove(old).catch(()=>{});
 return json(data);
}
