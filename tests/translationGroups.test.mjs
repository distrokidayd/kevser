import test from "node:test";
import assert from "node:assert/strict";
import {translationGroups} from "../app/lib/translationGroups.mjs";
const edition="1497-grc";
const base={edition,id:"one",source:"λόγος",section:"I",language:"Türkçe",translation:"Söz"};
test("Aynı bölüm ve kaynak yan yana gelir, başka eser ve eksik taslak karışmaz",()=>{
 const groups=translationGroups(edition,[base,{...base,id:"wrong",edition:"246-fa"},{...base,id:"two",section:"II"},{...base,id:"three",source:"ἄλλος"}],
 [{id:"draft",draft:{...base,source:" λόγος ".normalize("NFD"),translation:"Akıl"}},{id:"same",draft:{...base,translation:"Akıl"}},{id:"empty",draft:{...base,language:""}}]);
 assert.equal(groups.length,3);
 assert.deepEqual(groups[0].rows.map(r=>[r.id,r.local]),[["draft",true],["one",false]]);
 assert.equal(translationGroups(edition,[base])[0].rows.length,1);
});

import {studioTranslations,compareTranslations} from "../app/lib/translationGroups.mjs";
test("Stüdyoda karşılaştırma tek baskıya aittir, kişisel taslak ve ek alanlar alınmaz",async()=>{
 const ctrl=new AbortController();
 const request=async(url,opts)=>{
   assert.equal(url,"/api/book-translations?edition=1497-grc");
   assert.equal(opts.cache,"no-store");
   return {ok:true,json:async()=>({items:[{...base,private:"x"},{...base,id:"b",translation:"Sözcük"},{...base,id:"d",local:true},{...base,edition:"1497-en"}]})};
 };
 const groups=await studioTranslations(edition,false,ctrl.signal,request);
 assert.deepEqual(groups[0].rows.map(r=>r.id),["one","b"]);
 assert.equal("private" in groups[0].rows[0],false);
 assert.equal(compareTranslations(groups,"Türkçe","Sözcük")[0].rows.length,2);
 ctrl.abort();
 await assert.rejects(studioTranslations(edition,false,ctrl.signal,request));
});
test("Stüdyo denemesi ağ kullanmaz ve dil filtresi aynı kaynağı korur",async()=>{
 const groups=await studioTranslations("",true,new AbortController().signal,()=>assert.fail());
 assert.equal(compareTranslations(groups,"Türkçe","Şafak")[0].rows.length,2);
 assert.equal(compareTranslations(groups,"Français","Şafak").length,0);
 assert.equal(compareTranslations(groups,"Français","dawn")[0].rows.length,1);
});

import {comparisonPage} from "../app/lib/translationGroups.mjs";
test("Çeviri sayfaları aynı kaynağı bölmez, yenilenen listede seçilen öneriyi bulur",()=>{
 const groups=Array.from({length:13},(_,i)=>({rows:[{id:"a"+i},{id:"b"+i}]}));
 const first=comparisonPage(groups,null);
 assert.equal(first.rows.length,6);
 assert.equal(first.pages,3);
 assert.equal(first.previous,undefined);
 const second=comparisonPage(groups,first.next);
 assert.deepEqual(second.rows[0],groups[6]);
 assert.equal(second.previous,"a0");
 const last=comparisonPage(groups,second.next);
 assert.equal(last.rows.length,1);
 assert.equal(last.next,undefined);
 assert.equal(comparisonPage(groups.slice(1),second.next).page,1);
 assert.equal(comparisonPage(groups.slice(0,-1),second.next).missing,true);
 assert.equal(comparisonPage([],null).pages,0);
});
