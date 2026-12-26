import test from "node:test";
import assert from "node:assert/strict";
import {slotKey,mediaEntry,mediaTarget} from "../app/lib/mediaSlot.mjs";
const version="12345678-1234-1234-1234-123456789abc";
const sample={name:"deneme.wav",blob:new Blob(["test"],{type:"audio/wav"}),savedAt:11,version,
 fields:{kind:"Şerh",title:"Gül",otherKind:"",language:"Türkçe",summary:"",scope:"one",ranges:[["1","3"]],section:""}};
const catalog=[{id:"246",title:"Rubailer"}];
const key=slotKey("member","246-fa",2);
test("Media profile resolves the edition and mode without returning the blob",()=>{
 const row=mediaEntry(key,sample,"member",catalog);
 assert.equal(row.language,"fa");
 assert.equal(row.section,"1–3");
 assert.equal(row.kind,"Ses");
 assert.ok(!("blob" in row));
 assert.deepEqual(mediaTarget("#medya-taslagi-"+row.mediaTab+"-"+row.version),{tab:2,version});
 assert.equal(mediaEntry(key,sample,"other",catalog),null);
 const popular=mediaEntry(slotKey("member","popular-kitap-tr",2),sample,"member",[],[["Kitap","Yazar",,,,,,"yazar","kitap"]]);
 assert.equal(popular.popularPath,"/tr/books/yazar/kitap/tr");
});
test("Damaged entries, unknown books and unrelated anchors are ignored",()=>{
 for(const invalid of [null,{}, {...sample,version:"broken"}, {...sample,fields:null},{...sample,blob:null}])
   assert.equal(mediaEntry(key,invalid,"member",catalog),null);
 assert.equal(mediaEntry(key,sample,"member",[]),null);
 assert.equal(mediaEntry("bad",sample,"member",catalog),null);
 for(const hash of ["#medya-taslagi-3-legacy","#medya-taslagi-1-abc","#katki-yaz"])assert.equal(mediaTarget(hash),null);
});

test("Sesli taslağın bağlantısı seçilen popüler baskının dilini korur",()=>{
 const row=mediaEntry(slotKey("member","popular-kitap-en",2),sample,"member",[],[["Kitap","Yazar",,,,,,"yazar","kitap","en"]]);
 assert.equal(row.language,"en");
 assert.equal(row.popularPath,"/tr/books/yazar/kitap/en");
});

import {watchProfileDrafts} from "../app/lib/mediaSlot.mjs";
test("Gizlenen profilde taslak adları temizlenir, önceki medya sonucu geri gelemez",async()=>{
 const win=Object.assign(new EventTarget(),{document:new EventTarget()});
 const pending=[];
 let notify,text=0,visible;
 const stop=watchProfileDrafts(win,()=>new Promise(done=>pending.push(done)),rows=>visible=rows,
   ()=>text++,()=>{text=0},fn=>{notify=fn;return ()=>{notify=null}});
 function visibility(hidden){
   win.document.hidden=hidden;
   win.document.dispatchEvent(new Event("visibilitychange"));
 }
 assert.equal(text,1);
 visibility(true);
 notify();win.dispatchEvent(new Event("storage"));
 assert.equal(text,0);
 assert.equal(pending.length,1);
 assert.deepEqual(visible,[]);
 visibility(false);
 assert.equal(text,1);
 pending[1](["güncel"]);
 pending[0](["eski"]);
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(visible,["güncel"]);
 notify();
 win.dispatchEvent(new Event("pagehide"));
 stop();
 pending[2](["önceki hesap"]);
 visibility(false);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(notify,null);
 assert.deepEqual(visible,[]);
 assert.equal(text,0);
});
