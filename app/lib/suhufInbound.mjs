import {createHash} from "node:crypto";
import {importFields} from "./suhufSources.mjs";
import {previewSealsOnly} from "./sealPreview.mjs";

export function importEnabled(env){
 return env.VERCEL_ENV==="preview"&&!previewSealsOnly(env)&&env.KEVSER_SUHUF==="enabled"&&env.KEVSER_SUHUF_IMPORT==="enabled";
}
export const digest=token=>createHash("sha256").update(token).digest("hex");

export async function readImport(request){
 const limit=65536;
 if(Number(request.headers.get("content-length"))>limit)return {status:413};
 const reader=request.body?.getReader();
 if(!reader)return {status:400};
 let size=0;
 const chunks=[];
 try{
   for(;;){
     const {value,done}=await reader.read();
     if(done)break;
     size+=value.byteLength;
     if(size>limit){await reader.cancel();return {status:413}}
     chunks.push(value);
   }
   const input=JSON.parse(Buffer.concat(chunks).toString("utf8"));
   if(!input||typeof input!=="object"||Array.isArray(input))return {status:400};
   return {input};
 }catch{return {status:400}}finally{reader.releaseLock()}
}
export async function receiveImport(request,env,dbFactory){
 if(!importEnabled(env))return 403;
 const key=request.headers.get("x-kevser-key");
 if(!/^ks_[A-Za-z0-9_-]{43}$/.test(key||""))return 403;
 const {status,input}=await readImport(request);
 if(status)return status;
 const fields=importFields(input);
 if(!fields)return 400;
 const {error}=await dbFactory().rpc("receive_suhuf",{...fields,p_hash:digest(key)});
 return error?(error.code==="P1602"?429:403):200;
}
