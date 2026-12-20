import test from "node:test";
import assert from "node:assert/strict";
import {uploadReply,replyMediaEnabled} from "../app/lib/replyMedia.mjs";
import {publicReply} from "../app/lib/readerReplies.mjs";
const id="10000000-0000-0000-0000-000000000000";
function sample(){
 const data=new FormData();
 for(const [k,v] of Object.entries({member:"member",main:id,request:id,title:"Başlık",summary:"",language:"tr"}))data.set(k,v);
 data.set("file",new Blob(["RIFFxxxxWAVEaudio"],{type:"audio/wav"}),"a.wav");
 return data;
}
test("Reply media is preview-only and private fields stay private",()=>{
 const ref="a".repeat(20),env={VERCEL_ENV:"preview",KEVSER_REPLY_MEDIA:"enabled",KEVSER_TEST_SUPABASE_REF:ref,NEXT_PUBLIC_SUPABASE_URL:"https://"+ref+".supabase.co"};
 assert.equal(replyMediaEnabled(env),true);
 assert.equal(replyMediaEnabled({...env,VERCEL_ENV:"production"}),false);
 assert.equal(replyMediaEnabled({...env,KEVSER_TEST_SUPABASE_REF:""}),false);
 const row=publicReply({media_kind:"video",media_object:"hidden",media_digest:"hidden"});
 assert.equal(row.media,"video");
 assert.ok(!JSON.stringify(row).includes("hidden"));
});
test("Reject disguised bytes and clean only confirmed duplicates or rejections",async()=>{
 const removed=[],created=[];
 const bucket={upload:async obj=>{created.push(obj);return {}},remove:async ids=>removed.push(...ids)};
 let result;
 const db={storage:{from:()=>bucket},rpc:async(name,args)=>{
   assert.equal(name,"attach_reader_media");assert.equal(args.p_kind,"audio");assert.equal(args.p_member,"member");
   return result;
 }};
 const upload=form=>uploadReply(db,"member",form,{tr:"Türkçe"});
 const bad=sample();bad.set("file",new Blob(["not a sound file"],{type:"audio/wav"}));
 assert.equal((await upload(bad)).status,415);
 assert.equal(created.length,0);
 result={data:{thread_id:id,duplicate:false}};
 assert.equal((await upload(sample())).thread_id,id);
 result.data.duplicate=true;await upload(sample());
 result={error:{code:"P1003"}};await upload(sample());
 result={error:{code:"timeout"}};await upload(sample());
 assert.deepEqual(removed,[created[1],created[2]]);
});

test("Oturum değişmişse veya hesap belirsizse yanıt dosyasını depolamaya göndermez",async()=>{
 const data=sample();
 assert.equal((await uploadReply(null,"another",data,{})).status,409);
 data.append("member","another");
 assert.equal((await uploadReply(null,"member",data,{})).status,409);
 data.delete("member");
 assert.equal((await uploadReply(null,"member",data,{})).status,409);
});
