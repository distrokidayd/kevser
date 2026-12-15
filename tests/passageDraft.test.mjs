import test from "node:test";
import assert from "node:assert/strict";
import {makePassage,contributionText,takePassage,passageKey} from "../app/lib/passageDraft.mjs";
const book={id:"1497",language:"en"},page={title:"Book VII"};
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
