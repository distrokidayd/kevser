import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {sampleKeyFor,addEntry,readEntries} from "../app/lib/sampleContributions.mjs";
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
test("Boş, çok uzun ya da bilinmeyen türdeki katkı reddedilir, bozuk veri korunur",()=>{
 const key=sampleKeyFor(samples[1],null,false);
 for(const data of [{kind:"başka"},{text:"   "},{text:"a".repeat(5001)}])
   assert.throws(()=>addEntry(storage,key,{...comment,...data},false));
 values.set(key,"{}");
 assert.throws(()=>addEntry(storage,key,comment,false));
 assert.equal(values.get(key),"{}");
});
