import test from "node:test";
import assert from "node:assert/strict";
import {cleanHouse,houseBooks,housePatch,publishHouse,publisherShelf} from "../app/lib/house.mjs";
import {inScope} from "../app/lib/discussionShelf.mjs";
const b={id:"a".repeat(32),title:"Kıyı",author:"Test",language:"tr",genre:"Roman",translator:"",number:1,visible:true};
const draft={name:"Nehir",theme:"sea",about:"Tanıtım",books:[b,{...b,id:"b".repeat(32),visible:false}]};
test("Yayından kaldırma eksik formu kaydetmez ve eski taslağı korur",()=>{
 assert.deepEqual(housePatch(null,3,"hide"),{live:null,revision:4});
 assert.throws(()=>housePatch(null,0,"hide"));
 assert.throws(()=>housePatch(null,3,"publish"));
 assert.equal(housePatch(draft,3,"publish").live.books.length,1);
 assert.equal(Object.hasOwn(housePatch(draft,3,"draft"),"live"),false);
});
test("Ortak raf sorguları sınırlı çalışır, tek grup hatasında kitaplar ve sıra korunur",async()=>{
 const books=Array.from({length:1051},(_,id)=>({id,number:3}));
 let pending=0,peak=0,calls=0;
 const rows=await publisherShelf(books,async ids=>{
  calls++;
  peak=Math.max(peak,++pending);
  await new Promise(resolve=>setImmediate(resolve));
  pending--;
  if(ids[0]===25)throw Error("Örnek kesinti");
  return new Map(ids.map(id=>[id,{number:id===1050?5:1,count:id}]));
 });
 assert.equal(peak,4);
 assert.equal(calls,43);
 assert.deepEqual(rows.map(b=>b.id),books.map(b=>b.id));
 assert.deepEqual(rows[26],books[26]);
 assert.equal(rows[50].number,3);
 assert.equal(rows[1050].number,5);
 assert.equal(rows[1050].count,1050);
});
test("İki yayınevi, gizli kitap ve ortak raf",()=>{
 const rows=["a","b"].flatMap(id=>houseBooks({id,...publishHouse(cleanHouse(draft))},"tr"));
 assert.equal(inScope(rows,"platform").length,2);
 assert.equal(inScope(rows,"a").length,1);
 assert.equal(inScope(rows,"kevser").length,0);
 assert.notEqual(rows[0].id,rows[1].id);
 assert.equal(rows[0].versions[0].href,"/tr/publishers/a/"+b.id);
});
test("Yinelenen kimlik, bozuk baskı ve dışarıdan gelen sahip bilgisi",()=>{
 assert.throws(()=>cleanHouse({...draft,books:[b,b]}));
 assert.throws(()=>cleanHouse({...draft,books:[{...b,number:0}]}));
 assert.equal(cleanHouse({...draft,owner_id:"other"}).owner_id,undefined);
});
