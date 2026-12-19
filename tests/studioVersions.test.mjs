import test from "node:test";
import assert from "node:assert/strict";
import {studioVersions} from "../app/lib/studioVersions.mjs";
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
