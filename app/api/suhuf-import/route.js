import {matchesReader} from "../../lib/readerReplies.mjs";
import {randomBytes} from "node:crypto";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {importEnabled,digest,readImport,receiveImport} from "../../lib/suhufInbound.mjs";
import {networks,modes,sourceSession} from "../../lib/suhufSources.mjs";
const enabled=()=>importEnabled(process.env);
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(req){
 if(!enabled())return json({offline:true});
 const {userId,sessionId}=await auth();
 if(!userId)return json({},401);
 if(!matchesReader(req.headers,{userId,sessionId}))return json({error:"Oturum değişti. Sayfayı yenileyin."},409);
 const {data,error}=await classicDb().from("suhuf_sources").select("network,mode").eq("member",userId).not("secret_hash","is",null);
 return error?json({},503):json({sources:data,viewer:userId});
}
export async function POST(req){
 if(!enabled())return json({},403);
 if(req.headers.has("x-kevser-key")){
   const code=await receiveImport(req,process.env,classicDb);
   return json(code===200?{ok:true}:{},code);
 }
 if(req.headers.get("origin")!==new URL(req.url).origin)return json({},403);
 const {userId,sessionId}=await auth();
 if(!userId)return json({},401);
 if(!matchesReader(req.headers,{userId,sessionId}))return json({error:"Oturum değişti. Sayfayı yenileyin."},409);
 const {input,status}=await readImport(req);
 if(status)return json({},status);
 if(!sourceSession(input?.viewer,userId))return json({error:"Oturum değişti. Sayfayı yenileyin."},409);
 const {action,mode,network,id}=input;
 if(typeof network!=="string"||!Object.hasOwn(networks,network))return json({},400);
 const db=classicDb();
 if(action==="placement"){
   if(typeof input.previous!=="string"||!Object.hasOwn(modes,input.previous)||!["removed","only","both","draft"].includes(mode)||typeof id!=="string")return json({},400);
   const q=await db.from("suhuf_imports").update({placement:mode}).eq("member",userId).eq("network",network)
     .eq("id",id).eq("placement",input.previous).select("id").maybeSingle();
   return q.error||!q.data?json({},409):json({ok:true});
 }
 if(typeof mode!=="string"||!Object.hasOwn(modes,mode))return json({},400);
 if(action==="connect"){
   const token="ks_"+randomBytes(32).toString("base64url");
   const {error}=await db.from("suhuf_sources").upsert({member:userId,network,mode,secret_hash:digest(token)},{onConflict:"member,network"});
   return error?json({},409):json({token});
 }
 if(!["mode","revoke"].includes(action))return json({},400);
 const q=await db.from("suhuf_sources").update(action==="revoke"?{secret_hash:null}:{mode}).eq("member",userId).eq("network",network)
   .not("secret_hash","is",null).select("network").maybeSingle();
 return q.error||!q.data?json({},409):json({ok:true});
}
