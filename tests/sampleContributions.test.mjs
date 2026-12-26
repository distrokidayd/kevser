import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {replyPages} from "../app/lib/replyPages.mjs";
import {cardPreview} from "../app/lib/cardPreview.mjs";
import {sampleCard,sampleKeyFor,addEntry,readEntries} from "../app/lib/sampleContributions.mjs";
const samples=JSON.parse(readFileSync(new URL("../app/lib/popularSamples.json",import.meta.url),"utf8"));
const values=new Map();
const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
const comment={kind:"Yorum",text:"  İlk not  ",section:"2. sayfa"};
test("Popüler kitapta yorumlar yalnız ilgili eser, dil, kişi ve sekme altında görünür",()=>{
 const key=sampleKeyFor(samples[0],"a",false);
 addEntry(storage,key,comment,false);
 addEntry(storage,key,{...comment,kind:"Şerh",text:"İkinci not"},false);
 assert.deepEqual(readEntries(storage,key).map(r=>r.text),["İkinci not","İlk not"]);
 for(const other of [...samples.slice(1),[...samples[0],"en"]])
   assert.deepEqual(readEntries(storage,sampleKeyFor(other,"a",false)),[]);
 for(const member of [null,"b"])assert.deepEqual(readEntries(storage,sampleKeyFor(samples[0],member,false)),[]);
 const translation=sampleKeyFor(samples[0],"a",true);
 assert.deepEqual(readEntries(storage,translation),[]);
 addEntry(storage,translation,{...comment,kind:"English"},true);
 assert.equal(readEntries(storage,key).length,2);
});
test("Boş ya da bilinmeyen türdeki katkı reddedilir, bozuk veri korunur",()=>{
 const key=sampleKeyFor(samples[1],null,false);
 for(const data of [{kind:"başka"},{text:"   "},{section:"a".repeat(101)}])
   assert.throws(()=>addEntry(storage,key,{...comment,...data},false));
 values.set(key,"{}");
 assert.throws(()=>addEntry(storage,key,comment,false));
 assert.equal(values.get(key),"{}");
});

test("Uzun örnek katkılar ve çeviriler 180 kelimelik sayfalardan sonra tam okunur",()=>{
 const text=("Gökyüzünün altında\n\n".repeat(300)+"son");
 for(const translation of [false,true]){
   const key=sampleKeyFor(samples[0],"long",translation);
   addEntry(storage,key,{...comment,text},translation);
   const pages=replyPages(readEntries(storage,key)[0].text,180);
   assert.equal(pages.length,4);
   assert.equal(pages.join(""),text);
   const full={...storage,setItem(){throw Error("quota")}};
   assert.throws(()=>addEntry(full,key,comment,translation),/quota/);
   assert.equal(readEntries(storage,key)[0].text,text);
 }
});

test("Örnek kart başlık, özet ve bölümü korur, eski kayıtta metni gösterir",()=>{
 const k=sampleKeyFor(samples[0],"card",false);
 const [row]=addEntry(storage,k,{...comment,title:"Başlık",summary:"Özet"},false);
 const card=sampleCard(row,"tr");
 assert.deepEqual(cardPreview(card),{heading:"Başlık",copy:"Özet"});
 assert.equal(card.section.label,"2. sayfa");
 assert.equal(card.content,"İlk not");
 assert.equal(cardPreview(sampleCard({...comment,time:1},"tr")).heading,"İlk not");
 for(const extra of [{title:"a".repeat(61)},{summary:"a".repeat(141)}])
   assert.throws(()=>addEntry(storage,k,{...comment,...extra},false));
});

import {sampleEditorKey} from "../app/lib/sampleContributions.mjs";
test("Hızlı örnek kart ve çeviri taslakları farklıdır, yeni oturumda yeniden açılmaz",()=>{
 const scope={userId:"u",sessionId:"a",editionKey:"test",isLoaded:true};
 const key=sampleEditorKey(samples[0],scope,false);
 assert.equal(sampleEditorKey(samples[0],{...scope,showTranslations:true},false),key);
 assert.notEqual(sampleEditorKey(samples[0],scope,true),key);
 assert.notEqual(sampleEditorKey(samples[1],scope,false),key);
 assert.notEqual(sampleEditorKey(samples[0],{...scope,sessionId:"b"},false),key);
});
