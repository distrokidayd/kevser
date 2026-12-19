import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
const enabled=()=>process.env.VERCEL_ENV==="preview"&&process.env.KEVSER_BOOK_ROOMS==="enabled"&&!previewSealsOnly(process.env);
const json=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
function params(input,user){
 const {book,kind,event}=input;
 if(typeof book!=="string"||!book||!["chat","event","answer"].includes(kind))return null;
 if(kind==="answer"&&(typeof event!=="string"||!/^[0-9a-f-]{36}$/i.test(event)))return null;
 return {p_slug:book,p_kind:kind,p_member:user||null,p_event:kind==="answer"?event:null};
}
export async function GET(req){
 if(!enabled())return json({offline:true,items:[]});
 const args=params(Object.fromEntries(new URL(req.url).searchParams),(await auth()).userId);
 if(!args)return json({},400);
 const {data,error}=await classicDb().rpc("room_feed",args);
 return error?json({},503):json(data);
}
export async function POST(req){
 if(!enabled()||req.headers.get("origin")!==new URL(req.url).origin)return json({},403);
 const {userId}=await auth();
 if(!userId)return json({},401);
 const input=await req.json().catch(()=>null);
 const args=params(input||{},userId);
 if(!args||typeof input.body!=="string"||!input.body.trim())return json({},400);
 if(input.kind==="event"){
   if(typeof input.title!=="string"||!input.title.trim())return json({},400);
   if(input.link){try{if(new URL(input.link).protocol!=="https:")return json({},400)}catch{return json({},400)}}
   Object.assign(args,{p_title:input.title,p_start:input.start||null,p_venue:input.venue||null,p_link:input.link||null});
 }
 const {error}=await classicDb().rpc("post_to_room",{...args,p_body:input.body});
 if(error)return json({error:error.code==="P1402"?"En az 400 profil puanı gerekiyor.":"Gönderi kaydedilemedi."},409);
 return json({ok:true});
}
