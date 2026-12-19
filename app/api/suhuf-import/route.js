import {createHash,randomBytes} from "node:crypto";
import {auth} from "@clerk/nextjs/server";
import {classicDb} from "../../lib/classicServer";
import {previewSealsOnly} from "../../lib/sealPreview.mjs";
import {networks,modes,importFields} from "../../lib/suhufSources.mjs";
const enabled=()=>process.env.VERCEL_ENV==="preview"&&!previewSealsOnly(process.env)&&process.env.KEVSER_SUHUF==="enabled"&&process.env.KEVSER_SUHUF_IMPORT==="enabled";
const json=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const digest=token=>createHash("sha256").update(token).digest("hex");
export async function GET(){
 if(!enabled())return json({offline:true});
 const {userId}=await auth();
 if(!userId)return json({},401);
 const {data,error}=await classicDb().from("suhuf_sources").select("network,mode").eq("member",userId).not("secret_hash","is",null);
 return error?json({},503):json({sources:data});
}
export async function POST(req){
 if(!enabled())return json({},403);
 const length=Number(req.headers.get("content-length"));
 if(!length||length>65536)return json({},413);
 const input=await req.json().catch(()=>null);
 if(!input)return json({},400);
 const bearer=req.headers.get("authorization")?.match(/^Bearer (ks_[A-Za-z0-9_-]{43})$/);
 if(bearer){
   const fields=importFields(input);
   if(!fields)return json({},400);
   const {error}=await classicDb().rpc("receive_suhuf",{...fields,p_hash:digest(bearer[1])});
   return error?json({},error.code==="P1602"?429:403):json({ok:true});
 }
 if(req.headers.get("origin")!==new URL(req.url).origin)return json({},403);
 const {userId}=await auth();
 if(!userId)return json({},401);
 const {action,mode,network,id}=input;
 if(typeof network!=="string"||!Object.hasOwn(networks,network))return json({},400);
 const db=classicDb();
 if(action==="placement"){
   if(!["removed","only","both","draft"].includes(mode)||typeof id!=="string")return json({},400);
   const q=await db.from("suhuf_imports").update({placement:mode}).eq("member",userId).eq("network",network)
     .eq("id",id).neq("placement","removed").select("id").maybeSingle();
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
