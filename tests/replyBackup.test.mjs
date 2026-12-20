import test from "node:test";
import assert from "node:assert/strict";
import {replyAttempts,checkedReply,replyKey,saveReply,readReply,forgetReply} from "../app/lib/replyBackup.mjs";
const store=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
const draft={text:"🌹\n".repeat(6000),title:"Türkçe",summary:"Bir açıklama",language:"tr"};
test("Reply backups never cross accounts, contributions or branches",()=>{
 const s=store(),key=replyKey("a","b","c");
 const raw=saveReply(s,key,{...draft,secret:"ignored"});
 assert.deepEqual(readReply(s,key,{tr:true}),draft);
 assert.ok(!raw.includes("secret"));
 for(const other of [replyKey("b","b","c"),replyKey("a","c","c"),replyKey("a","b"),replyKey(null,"b")]){
   assert.equal(readReply(s,other,{tr:true}),null);
 }
 s.setItem("other",raw);
 assert.throws(()=>readReply(s,"other",{tr:true}));
 assert.throws(()=>readReply(s,key,{en:true}));
});
test("Old submission cannot erase a newer draft",()=>{
 const s=store(),key=replyKey("a","b");
 const first=saveReply(s,key,draft);
 const second=saveReply(s,key,{...draft,text:"new"});
 assert.equal(forgetReply(s,key,first),false);
 assert.equal(forgetReply(s,key,second),true);
 assert.equal(readReply(s,key,{tr:true}),null);
 assert.throws(()=>saveReply({setItem(){throw Error("quota")}},key,draft),/quota/);
});

test("Kapanan formun geç gelen onayı aynı içerikli yeni taslağı silemez",async()=>{
 const s=store(),key=replyKey("a","b"),controller=new AbortController();
 const raw=saveReply(s,key,draft);
 const pending=Promise.resolve({ok:true,thread_id:"thread"}).then(result=>{
   const accepted=checkedReply(controller.signal,{ok:true},result);
   if(accepted?.ok)forgetReply(s,key,raw);
   return accepted;
 });
 controller.abort();
 saveReply(s,key,draft);
 assert.equal(await pending,null);
 assert.equal(s.getItem(key),raw);
});
test("Yanıt ancak başarılı HTTP sonucu ve dizi kimliğiyle doğrulanır",()=>{
 const {signal}=new AbortController();
 const success={ok:true,thread_id:"thread"};
 assert.equal(checkedReply(signal,{ok:true},success).ok,true);
 assert.equal(checkedReply(signal,{ok:false},success).ok,false);
 for(const body of [null,{ok:true},{ok:true,thread_id:" "},{error:"Oturum değişti."}])
   assert.equal(checkedReply(signal,{ok:true},body).ok,false);
});

test("Sekmeler arasında geçiş belirsiz kalan yanıt gönderimini çoğaltmaz",()=>{
 const attempts=replyAttempts(),fields={title:"Başlık",summary:"Özet"};
 const file=new Blob(["ses"]);
 const first=attempts.id("text","metin",fields,"tr");
 const audio=attempts.id("audio",file,fields,"tr");
 assert.notEqual(audio,first);
 assert.equal(attempts.id("text","metin",{...fields},"tr"),first);
 attempts.confirmed("text");
 assert.notEqual(attempts.id("text","metin",fields,"tr"),first);
 assert.equal(attempts.id("audio",file,fields,"tr"),audio);
 assert.notEqual(attempts.id("audio",new Blob(["başka"]),fields,"tr"),audio);
});
test("Yanıt metni, başlığı, açıklaması veya okuma dili değişince yeni işlem başlar",()=>{
 const attempts=replyAttempts();
 let previous;
 for(const [content,title,summary,language] of [
   ["a","b","c","tr"],["d","b","c","tr"],["d","e","c","tr"],["d","e","f","tr"],["d","e","f","en"]
 ]){
   const id=attempts.id("text",content,{title,summary},language);
   assert.notEqual(id,previous);
   previous=id;
 }
});
