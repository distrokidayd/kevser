import test from "node:test";
import assert from "node:assert/strict";
import {searchClassics,searchPopular,selectLanguage} from "../app/lib/classicSearch.mjs";

test("Çoklu dil seçimi ekler, çıkarır ve son seçim kalkınca tümüne döner",()=>{
 let filters=["original"];
 for(const code of ["tr","en"])filters=selectLanguage(filters,code,true);
 assert.deepEqual(filters,["original","tr","en"]);
 assert.deepEqual(selectLanguage(filters,"tr",true),["original","en"]);
 assert.deepEqual(selectLanguage(filters,"en",false),["en"]);
 assert.deepEqual(selectLanguage(filters,"all",true),["all"]);
 assert.deepEqual(selectLanguage(["all"],"tr",true),["tr"]);
 assert.deepEqual(selectLanguage(["tr"],"tr",true),["all"]);
});
test("Seçili dillerin birleşiminde her eser bir kez görünür ve ilk uygun baskı açılır",()=>{
 const books=[{id:"p",title:"Devlet",author:"Platon"},{id:"r",title:"Rubailer",author:"Ömer Hayyam"}];
 const ed=[["p","en"],["p","grc"],["r","tr"]].map(([work_id,language])=>({work_id,language,is_original:language==="grc"}));
 const run=filter=>searchClassics(books,ed,{filter}).visible.map(r=>r.current.language);
 assert.deepEqual(run(["original","en","tr"]),["grc","tr"]);
 assert.deepEqual(run(["en","tr"]),["en","tr"]);
 assert.deepEqual(run("original"),["grc"]);
 assert.deepEqual(run(["de"]),[]);
});
test("Popüler kitaplarda tür, dil, eser ve yazar araması birlikte çalışır",()=>{
 const a=["Kıyıda Bir Ev","Ekin Tuna","Öykü"], b=["Şiir","Yazar","Şiir"];
 const c=["Book","Writer","Öykü",0,"","","","","","en"];
 const run=(filters,genre,query="")=>searchPopular([a,b,c],filters,genre,query,"featured");
 assert.deepEqual(run(["tr","en"],"Öykü"),[a,c]);
 assert.deepEqual(run(["tr","en"],"Öykü","ekin kiyida"),[a]);
 assert.deepEqual(run(["en"],"Şiir"),[]);
 assert.deepEqual(run(["all"],"Tümü"),[a,b,c]);
});
