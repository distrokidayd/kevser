import test from "node:test";
import assert from "node:assert/strict";
import {blank,readShelf,saveVersion} from "../app/lib/translationShelf.mjs";
function fake(){
  const map=new Map();
  return {get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
}
const draft={...blank(),section:"VII",translation:"İlk çalışma"};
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
