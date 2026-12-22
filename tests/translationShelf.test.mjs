import test from "node:test";
import assert from "node:assert/strict";
import {blank,readShelf,saveVersion} from "../app/lib/translationShelf.mjs";
import {draftFile,importDraft,draftIndex} from "../app/lib/translationShelf.mjs";
import {librarySearch} from "../app/lib/librarySearch.mjs";
function fake(){
  const map=new Map();
  return {get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
}
const draft={...blank(),section:"VII",translation:"İlk çalışma"};
test("Kitaplık yalnızca oturum sahibinin baskılarını ve doğru sürüm bağlantısını gösterir",()=>{
  const s=fake(),books=[{id:"1497",title:"Devlet",author:"Platon"}];
  const row=saveVersion(s,"kevser-ceviri-taslagi:1497-en","a",draft);
  saveVersion(s,"kevser-ceviri-taslagi:1497-grc","b",draft);
  const index=draftIndex(s,"a",books);
  assert.equal(index.length,1);
  assert.equal(index[0].language,"en");
  assert.equal(row.id.endsWith(":"+index[0].version),true);
  assert.equal(draftIndex(s,null,books).length,0);
  assert.equal(librarySearch([],[],books,{},"platon","en",index).drafts.length,1);
  assert.equal(librarySearch([],[],books,{},"","grc",index).drafts.length,0);
});
test("Dosya yalnızca doğru baskıya aktarılır, üye bilgisi taşınmaz",()=>{
  const text=draftFile("1497-en",{...draft,userId:"private"});
  assert.doesNotMatch(text,/private/);
  assert.deepEqual(importDraft(text,"1497-en"),draft);
  assert.throws(()=>importDraft(text,"1497-grc"),/başka bir baskıya/);
  assert.throws(()=>importDraft("null","1497-en"));
  assert.throws(()=>importDraft(draftFile("1497-en",{...draft,source:"a".repeat(12001)}),"1497-en"));
});
test("İki sekmeden kaydedilen ayrı metinler kalır, aynı metin tekrarlanmaz",()=>{
  const s=fake();
  const first=saveVersion(s,"1497-en","a",draft);
  saveVersion(s,"1497-en","a",{...draft,translation:"Yeni metin"});
  assert.equal(saveVersion(s,"1497-en","a",draft).id,first.id);
  assert.equal(readShelf(s,"1497-en","a").length,2);
  assert.equal(readShelf(s,"1497-en","b").length,0);
  assert.equal(readShelf(s,"1497-grc","a").length,0);
  assert.equal(readShelf(s,"1497-en",null).length,0);
});
test("Eski kayıt yalnızca misafir listesinde korunur",()=>{
  const s=fake();
  s.setItem("246-fa",JSON.stringify(draft));
  assert.deepEqual(readShelf(s,"246-fa",null)[0].draft,draft);
  assert.equal(readShelf(s,"246-fa","a").length,0);
  assert.equal(saveVersion(s,"246-fa",null,blank()),null);
  assert.equal(s.length,1);
});

import {draftOperations} from "../app/lib/translationShelf.mjs";
test("Hesaba geri dönülse bile eski dosya ve paylaşım yeni işlemi etkilemez",async()=>{
  const ops=draftOperations();
  const old=ops.start();
  let finish;
  const file=new Promise(resolve=>{finish=resolve});
  let current="Yeni taslak",busy=true;
  const reading=file.then(text=>{
    if(!old.aborted)current=importDraft(text,"1497-en").translation;
  }).finally(()=>{if(!old.aborted)busy=false});
  ops.cancel();
  const other=ops.start();
  ops.cancel();
  const restored=ops.start();
  finish(draftFile("1497-en",draft));
  await reading;
  assert.equal(current,"Yeni taslak");
  assert.equal(busy,true);
  assert.equal(other.aborted,true);
  assert.equal(restored.aborted,false);
  const next=ops.start();
  assert.equal(restored.aborted,true);
  assert.equal(next.aborted,false);
  ops.cancel();
  assert.equal(next.aborted,true);
});
