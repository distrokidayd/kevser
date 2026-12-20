import test from "node:test";
import assert from "node:assert/strict";
import {studioVersions,watchStudioVersions} from "../app/lib/studioVersions.mjs";
const rows=Array.from({length:15},(_,i)=>({edition:i%2?"246-fa":"file-b",time:15-i,filename:"Şiir.epub",title:i===0?"Yeni":"Ömer Hayyam"}));
test("EPUB sürümleri Türkçe ad ve dosya adıyla aranır, liste aşamalı açılır",()=>{
 const found=studioVersions(rows,"omer SIIR","all");
 assert.equal(found.count,14);
 assert.equal(found.visible.length,10);
 assert.equal(studioVersions(rows,"","all","",20).visible.length,15);
 assert.equal(studioVersions(rows,"246-fa","all").count,7);
});
test("Son sürüm gerçek baskı kimliğiyle belirlenir, eski eşleşme son sürüm olmaz",()=>{
 assert.deepEqual(studioVersions(rows,"","latest").visible,rows.slice(0,2));
 assert.deepEqual(studioVersions(rows,"hayyam","latest").visible,[rows[1]]);
 assert.equal(studioVersions(rows,"","current","file-b").count,8);
 assert.equal(studioVersions(rows,"","current","x").count,0);
});

test("Sekmeye dönüşte yalnız güncel liste kaybolan açık sürümü bildirir",async()=>{
 const events=new EventTarget(),pending=[],results=[],opened={current:"a"};
 const stop=watchStudioVersions(events,()=>new Promise(resolve=>pending.push(resolve)),opened,
   (rows,missing)=>results.push(missing),()=>assert.fail());
 const focus=()=>events.dispatchEvent(new Event("focus"));
 focus();
 pending[1]([{version:"a"}]);pending[0]([]);
 await Promise.resolve();
 focus();opened.current="b";pending[2]([]);
 await Promise.resolve();
 focus();pending[3]([{version:"a"}]);
 await Promise.resolve();
 focus();stop();pending[4]([]);focus();
 await Promise.resolve();
 assert.deepEqual(results,[false,false,true]);
 assert.equal(pending.length,5);
});

test("Son sürüm etiketi saat geri alınsa da kayıt sırasına uyar",()=>{
 const old={...rows[0],time:500},a={...old,time:200,sequence:1},b={...old,time:100,sequence:2};
 for(const items of [[old,a,b],[b,a,old]])assert.deepEqual(studioVersions(items,"","latest").visible,[b]);
});
