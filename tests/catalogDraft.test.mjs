import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {catalogRows,amount,draftKey,checkDraft} from "../app/lib/catalogDraft.mjs";
const data=name=>JSON.parse(readFileSync("app/lib/"+name+".json","utf8"));
const books=data("klasikler"),samples=data("popularSamples");
const original={id:"246-fa",work_id:"246",language:"fa",is_original:true,source_kind:"external",price_kurus:0};
const translated={...original,id:"246-en",is_original:false,language:"en",source_kind:"private"};
test("Books, translations, members and samples use distinct draft keys",()=>{
 const rows=catalogRows([translated,original],books,samples);
 assert.equal(rows.length,2+samples.length);
 assert.equal(rows.find(r=>r.work_id==="246").language,"fa");
 assert.equal(new Set(rows.map(r=>draftKey("a",r))).size,rows.length);
 assert.notEqual(draftKey("a",original),draftKey("b",original));
 assert.throws(()=>draftKey(null,original));
 assert.equal(amount(rows.find(r=>r.sample),"12,05"),1205);
});
test("Free originals and non-private editions cannot be priced",()=>{
 for(const row of [original,{...translated,source_kind:"catalog"},{...translated,source_kind:"external"}]){
   assert.equal(amount(row,"1"),null);
   assert.equal(amount(row,"0"),0);
   assert.throws(()=>checkDraft(row,{price:1,file:null}));
 }
 assert.equal(amount(translated,"14,7"),1470);
 assert.equal(amount(translated,"0.09"),9);
 for(const bad of ["", "0.001","-1","1e5","21474836,48"])assert.equal(amount(translated,bad),null);
});
test("Only local image blobs can be selected as covers",()=>{
 const file=new Blob(["example"],{type:"image/png"});
 assert.equal(checkDraft(original,{file,price:0}).file,file);
 for(const invalid of [new Blob(),new Blob(["svg"],{type:"image/svg+xml"}),"URL"])
   assert.throws(()=>checkDraft(original,{file:invalid,price:0}));
});

import {draftShelfPage,savedCard} from "../app/lib/catalogDraft.mjs";
test("Kayıtlı taslak rafı yalnız seçili bölüm ve üyenin baskılarını sayfalar",()=>{
 const rows=Array.from({length:12},(_,i)=>({id:String(i),sample:i>9}));
 const ids=new Set(rows.slice(1).map(r=>r.id));
 const first=draftShelfPage(rows,ids,"classic",0);
 assert.equal(first.total,9);
 assert.deepEqual(first.rows,rows.slice(1,9));
 assert.deepEqual(draftShelfPage(rows,ids,"classic",1).rows,[rows[9]]);
 ids.delete("9");
 assert.equal(draftShelfPage(rows,ids,"classic",1).page,0);
 assert.deepEqual(draftShelfPage(rows,ids,"popular",0).rows,rows.slice(10));
 assert.equal(draftShelfPage(rows,new Set(),"classic",0).pages,0);
});
test("Taslak karşılaştırması geçersiz fiyatı veya okunamayan kapağı göstermez",async()=>{
 const read=async(member,row)=>({price:member==="a"?0:45,file:null,private:"hidden",id:row.id});
 assert.deepEqual(await savedCard("a",original,read),{price:0,file:null});
 assert.equal(await savedCard("b",original,read),null);
 assert.equal(await savedCard("a",original,async()=>({price:0,file:"url"})),null);
 assert.equal(await savedCard("a",original,async()=>{throw Error()}),null);
});

test("Tüm taslaklar iki kataloğu birlikte arar ve aynı eserin baskılarını ayırır",()=>{
 const rows=[
  {id:"246-fa",title:"Rubailer",author:"Ömer Hayyam",language:"fa",is_original:true},
  {id:"246-en",title:"Rubailer",author:"Ömer Hayyam",language:"en"},
  {id:"p-1",title:"Kıyıda Bir Ev",author:"Ekin Tuna",language:"tr",sample:true},
  {id:"p-2",title:"Kıyıda Bir Ev",language:"en",sample:true}
 ];
 const ids=new Set(["246-en","246-fa","p-1"]);
 const find=(query,group="all")=>draftShelfPage(rows,ids,group,0,query,{en:"İngilizce",fa:"Farsça",tr:"Türkçe"}).rows.map(r=>r.id);
 assert.deepEqual(find(""),["246-fa","246-en","p-1"]);
 assert.deepEqual(find("Omer ingilizce"),["246-en"]);
 assert.deepEqual(find("özgün FARSCA"),["246-fa"]);
 assert.deepEqual(find("KIYIDA"),["p-1"]);
 assert.deepEqual(find("246-en","popular"),[]);
 assert.deepEqual(find("Ekin","classic"),[]);
 assert.deepEqual(find("p-2"),[]);
});

import {catalogMatches} from "../app/lib/catalogDraft.mjs";
test("Yönetici taslaksız baskıyı dil, yazar ve kodla bulur, rafın kapsamı değişmez",()=>{
 const originals=[
  {id:"246-fa",title:"Rubailer",author:"Ömer Hayyam",is_original:true,language:"fa"},
  {id:"246-en",title:"Rubailer",author:"Ömer Hayyam",language:"en"},
  {id:"p1",title:"Kıyıda Bir Ev",author:"Ekin Tuna",sample:true,language:"tr"}
 ];
 const names={fa:"Farsça",en:"İngilizce",tr:"Türkçe"};
 const ids=new Set(["246-fa"]);
 assert.deepEqual(catalogMatches(originals,"omer RUB ingilizce",names),[originals[1]]);
 assert.deepEqual(catalogMatches(originals,"246-fa özgün",names),[originals[0]]);
 assert.deepEqual(catalogMatches(originals,"kiyida tuna",names),[originals[2]]);
 assert.deepEqual(catalogMatches(originals,"",names),originals);
 assert.deepEqual(catalogMatches(originals,"bilinmeyen",names),[]);
 assert.equal(draftShelfPage(originals,ids,"all",0,"ingilizce",names).total,0);
});

import {catalogBackup,restoreCatalogBackup} from "../app/lib/catalogDraft.mjs";
test("Kapak yedeği yalnız eşleşen baskıya açılır ve hesap bilgisini taşımaz",async()=>{
 const file=new Blob(["örnek"],{type:"image/png"});
 const backup=catalogBackup(translated,{price:1234,file,member:"hidden-member",version:"hidden-version"});
 assert.doesNotMatch(await backup.text(),/hidden-/);
 const restored=await restoreCatalogBackup(translated,backup);
 assert.equal(restored.price,1234);
 assert.equal(restored.file.type,file.type);
 assert.equal(await restored.file.text(),"örnek");
 for(const change of [{language:"fr"},{id:"246-fa"},{sample:true},{work_id:"other"},{is_original:true}])
   await assert.rejects(restoreCatalogBackup({...translated,...change},backup),/edition/);
 await assert.rejects(restoreCatalogBackup({...translated,source_kind:"catalog"},backup));
 for(const broken of [backup.slice(0,-1),new Blob([backup,"x"]),new Blob(["{}"]),new Blob(["123456"])])
   await assert.rejects(restoreCatalogBackup(translated,broken));
});
test("Özgün baskı yedeği ücretsiz kalır ve katalog kapağını kullanabilir",async()=>{
 const draft={price:0,file:null};
 assert.deepEqual(await restoreCatalogBackup(original,catalogBackup(original,draft)),draft);
 assert.throws(()=>catalogBackup(original,{price:10,file:null}));
});

import {editionSearchPage} from "../app/lib/catalogDraft.mjs";
test("Baskı aramasında tüm sonuçlara ulaşılır, daralan arama boş sayfada kalmaz",()=>{
 const list=Array.from({length:13},(_,i)=>({id:"edition-"+i,title:"Deneme "+i,language:"tr",author:"Örnek"}));
 const find=(q,n)=>editionSearchPage(list,q,{tr:"Türkçe"},n);
 assert.deepEqual([0,1,2].flatMap(n=>find("örnek",n).rows),list);
 assert.deepEqual(find("edition-12",2).rows,[list[12]]);
 assert.equal(find("absent",1).total,0);
});
