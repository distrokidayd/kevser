import test from "node:test";
import assert from "node:assert/strict";
import {receiveImport,readImport,digest} from "../app/lib/suhufInbound.mjs";
import {videoId,sourceItems,importTemplate} from "../app/lib/suhufSources.mjs";
import {blockPreviewWrite} from "../app/lib/sealPreview.mjs";
const ref="a".repeat(20);
const env={VERCEL_ENV:"preview",KEVSER_TEST_SUPABASE_REF:ref,NEXT_PUBLIC_SUPABASE_URL:"https://"+ref+".supabase.co",KEVSER_SUHUF:"enabled",KEVSER_SUHUF_IMPORT:"enabled"};
const key="ks_"+"x".repeat(43);
const request=(body,headers={"X-Kevser-Key":key})=>new Request("https://preview.invalid/api/suhuf-import",{method:"POST",headers,body});
const data=JSON.stringify({network:"youtube",link:"https://youtu.be/abcdefghijk",member:"ignored"});
test("Import requests are independent of the Clerk session, disabled outside the isolated preview",async()=>{
 let calls=0;
 function db(){return {rpc:async(name,args)=>{
   calls++;
   assert.equal(name,"receive_suhuf");
   assert.equal(args.p_hash,digest(key));
   assert.equal(args.p_public,false);
   assert.equal(JSON.stringify(args).includes(key),false);
   assert.equal(args.p_member,undefined);
   return {error:null};
 }}}
 assert.equal(blockPreviewWrite(env,"POST","/api/suhuf-import"),false);
 assert.equal(blockPreviewWrite({...env,KEVSER_TEST_SUPABASE_REF:""},"POST","/api/suhuf-import"),true);
 assert.equal(await receiveImport(request(data),env,db),200);
 assert.equal(await receiveImport(request(data,{Authorization:"Bearer "+key}),env,db),403);
 for(const update of [{VERCEL_ENV:"production"},{KEVSER_TEST_SUPABASE_REF:""},{KEVSER_SUHUF_IMPORT:"disabled"}]){
   assert.equal(await receiveImport(request(data),{...env,...update},db),403);
 }
 assert.equal(calls,1);
 assert.equal((await readImport(request("ğ".repeat(32769)))).status,413);
 assert.equal((await readImport(request("{"))).status,400);
});
test("Media embeds only use recognized YouTube IDs and filters never double count feed copies",()=>{
 for(const url of ["https://youtu.be/abcdefghijk","https://www.youtube.com/watch?v=abcdefghijk&t=9","https://youtube.com/shorts/abcdefghijk"]){
   assert.equal(videoId("youtube",url),"abcdefghijk");
 }
 assert.equal(videoId("youtube","https://youtube.com.invalid/watch?v=abcdefghijk"),null);
 assert.equal(videoId("youtube","https://youtube.com/watch?v=abc%2Fdefghijk"),null);
 assert.equal(JSON.parse(importTemplate("reddit")).visibility,"review");
 const items=["only","draft","both"].map(placement=>({placement,network:"x",section:"x"}));
 items.push({...items[2],section:"posts"});
 assert.equal(sourceItems(items,"x","draft").length,1);
 assert.equal(sourceItems(items,"x","sent").length,2);
 assert.equal(sourceItems(items,"youtube","all").length,0);
});
