import test from "node:test";
import assert from "node:assert/strict";
import {makePassage,contributionText,takePassage,passageKey} from "../app/lib/passageDraft.mjs";
import {translationKey,translationStart} from "../app/lib/passageDraft.mjs";
const book={id:"1497",language:"en"},page={title:"Book VII"};
test("Çeviri ve katkı aynı sekmede birbirlerinin seçimini tüketmez",()=>{
  const passage=makePassage(book,page,6,"a".repeat(12000),true);
  const entries=new Map([[translationKey,JSON.stringify(passage)]]);
  const store={getItem:k=>entries.get(k)??null,removeItem:k=>entries.delete(k)};
  assert.equal(takePassage(store,"1497-en"),null);
  assert.equal(takePassage(store,"1497-grc",translationKey),null);
  assert.deepEqual(takePassage(store,"1497-en",translationKey),passage);
  assert.equal(entries.size,0);
  for(const value of [" ","a".repeat(12001)])assert.throws(()=>makePassage(book,page,6,value,true),RangeError);
});
test("Kayıtlı çeviri korunur ve yeni kaynak onunla karışmaz",()=>{
  const choice=makePassage(book,page,6,"First\nSecond",true);
  const saved=Object.freeze({section:"Eski bölüm",source:"Eski kaynak",translation:"Önceki çeviri",language:"Français"});
  const result=translationStart(saved,choice);
  assert.equal(result.draft,saved);
  assert.deepEqual(result.incoming,{source:choice.quote,section:choice.section,language:"Français",translation:""});
  assert.equal(translationStart(result.incoming,choice).incoming,undefined);
  assert.equal(translationStart({},choice).draft.source,choice.quote);
});
test("Seçilen satırlar yalnız ilgili baskıya bir kez taşınır",()=>{
  const item=makePassage(book,page,6,"  First\nSecond ");
  const state=new Map([[passageKey,JSON.stringify(item)]]);
  const store={getItem:k=>state.get(k)??null,removeItem:k=>state.delete(k)};
  assert.equal(takePassage(store,"1497-grc"),null);
  assert.equal(takePassage(store,"246-en"),null);
  const saved=takePassage(store,"1497-en");
  assert.equal(contributionText(saved,"Şerh","Yazım"),"Şerh · 7. bölüm · Book VII (EN)\n\n“First\nSecond”\n\nYazım");
  assert.equal(takePassage(store,"1497-en"),null);
});
test("Alıntısız bölüm, normal yorum ve uzun seçim",()=>{
  assert.equal(contributionText(makePassage(book,page,6,""),"Makale","Metin"),"Makale · 7. bölüm · Book VII (EN)\n\nMetin");
  assert.equal(contributionText(null,"Şerh","Metin"),"Metin");
  assert.throws(()=>makePassage(book,page,6,"a".repeat(4001)));
});

import {selectionSlot,readingPositionKey} from "../app/lib/passageDraft.mjs";
test("Okur seçimi yalnız doğru oturum, baskı ve hedefte bir kez açılır",()=>{
 const data=new Map();
 const storage={getItem:k=>data.get(k)??null,removeItem:k=>data.delete(k)};
 for(const translate of [true,false]){
   const draft=makePassage(book,page,0,"Metin",translate);
   const slot=(member,session)=>selectionSlot(draft.edition,translate,member,session);
   data.set(slot("a","one"),JSON.stringify(draft));
   for(const wrong of [slot("b","two"),slot("a","two"),slot(null,null),
     selectionSlot("1497-grc",translate,"a","one"),selectionSlot(draft.edition,!translate,"a","one")]){
     assert.equal(takePassage(storage,draft.edition,wrong),null);
   }
   assert.deepEqual(takePassage(storage,draft.edition,slot("a","one")),draft);
   assert.equal(data.size,0);
 }
 assert.equal(new Set([null,"a","b"].map(member=>readingPositionKey(book,member))).size,3);
 assert.notEqual(readingPositionKey(book,"a"),readingPositionKey({...book,editionId:"1497-en-b"},"a"));
});
