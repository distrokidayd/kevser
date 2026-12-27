import test from "node:test";
import assert from "node:assert/strict";
import {acceptance} from "../app/lib/acceptance.mjs";
const bytes=Buffer.from("RIFF1234WAVEfmt 123456789");
const row={agreement_text:"İlk sürüm",audio_type:"audio/wav",accepted_at:"2026-12-15T12:00:00Z",audio_bytes:"\\x"+bytes.toString("hex")};
test("Başvurudaki sözleşme ve ses kaydı birlikte okunur",()=>{
 assert.deepEqual(acceptance(row),{agreement:"İlk sürüm",acceptedAt:row.accepted_at,url:"data:audio/wav;base64,"+bytes.toString("base64")});
});
test("Eksik sözleşme, hatalı tür ve bozuk kayıt reddedilir",()=>{
 assert.equal(acceptance(null),null);
 for(const change of [{agreement_text:" "},{audio_bytes:null},{accepted_at:"?"},{audio_type:"text/html"},{audio_bytes:row.audio_bytes+"xx"},{audio_bytes:row.audio_bytes+"a"}])
   assert.equal(acceptance({...row,...change}),null);
});

import {publisherReviewAccess} from "../app/lib/reportReview.mjs";
test("Yayıncı listesi, sesli kabul ve karar eski hesapla ya da ortak önizlemede açılmaz",()=>{
 const request=(id,session="new")=>new Request("https://example.invalid",{headers:id?{"x-kevser-member":id,"x-kevser-session":session}:{}});
 assert.equal(publisherReviewAccess(request("a"),"a","a",false,"new"),200);
 assert.equal(publisherReviewAccess(request("a","old"),"a","a",false,"new"),409);
 assert.equal(publisherReviewAccess(request("a"),"a","a",false,null),409);
 const partial=new Request("https://example.invalid",{headers:{"x-kevser-member":"a"}});
 assert.equal(publisherReviewAccess(partial,"a","a",false,"new"),409);
 assert.equal(publisherReviewAccess(request("a"),"a","a",true,"new"),403);
 assert.equal(publisherReviewAccess(request("a"),"b","a",false,"new"),403);
 assert.equal(publisherReviewAccess(request("a"),null,null,false,"new"),403);
 assert.equal(publisherReviewAccess(request("b"),"a","a",false,"new"),409);
 assert.equal(publisherReviewAccess(request(),"a","a",false,"new"),409);
});

import {readFileSync} from "node:fs";
import {voiceType,maxVoice} from "../app/lib/voice.mjs";
import {profileReadMatches} from "../app/lib/previewKey.mjs";
test("Sesli başvuruda çok satırlı sözleşme aynen korunur ve eski oturum kaydedilmez",async()=>{
 const source=readFileSync(new URL("../app/api/publisher/apply/route.js",import.meta.url),"utf8")
   .replace(/^import .*$/gm,"").replace("export async function","async function");
 const saved=[];
 const post=Function("auth","previewSealsOnly","profileReadMatches","classicDb","voiceType","maxVoice","process",source+"\nreturn POST")(
   async()=>({userId:"reader",sessionId:"current"}),()=>false,profileReadMatches,
   ()=>({rpc:async(_,args)=>{if(args.form.agreement==="v1")return {data:"changed"};saved.push(args.form.agreement);return {data:"submitted"}}}),voiceType,maxVoice,{env:{KEVSER_PUBLISHER_APPLY:"enabled"}});
 async function send(encoded,session="current"){
   const form=new FormData();
   for(const [key,value] of Object.entries({fullName:"Test",email:"a@example.invalid",reason:"Test",accepted:"yes",agreementJson:encoded}))form.set(key,value);
   form.set("voice",new Blob([bytes],{type:"audio/wav"}),"test.wav");
   return post(new Request("https://example.invalid",{method:"POST",headers:{"x-kevser-member":"reader","x-kevser-session":session},body:form}));
 }
 const contract="İlk madde\n\nİkinci madde\r\nSon satır ";
 assert.equal((await send(JSON.stringify(contract),"old")).status,409);
 for(const invalid of ["{","null","[]",JSON.stringify("x".repeat(60001))])assert.equal((await send(invalid)).status,400);
 const stale=await send(JSON.stringify("v1"));
 assert.equal(stale.status,409);
 assert.equal((await stale.json()).code,"AGREEMENT_CHANGED");
 assert.equal(saved.length,0);
 assert.equal((await send(JSON.stringify(contract))).status,200);
 assert.deepEqual(saved,[contract]);
});
