import test from "node:test";
import assert from "node:assert/strict";
import {publisherState,canSaveHouse} from "../app/lib/publisherState.mjs";
test("Yayınevi paneli yalnızca ilk oturum ve güncel onayla kayıt kabul eder",()=>{
  const original={userId:"a",sessionId:"s1",...publisherState({role:"publisher"},null)};
  const allowed=current=>canSaveHouse(current,"a","s1");
  assert.equal(allowed(original),true);
  assert.equal(allowed(null),false);
  assert.equal(allowed({...original,userId:"b"}),false);
  assert.equal(allowed({...original,sessionId:"s2"}),false);
  assert.equal(allowed({...original,...publisherState(null,{status:"approved"})}),false);
  assert.equal(canSaveHouse({approved:true},undefined,undefined),false);
});
test("Başvuru onayı tek başına stüdyo yetkisi vermez",()=>{
  assert.deepEqual(publisherState(null,{status:"approved"}),{approved:false,status:"sync"});
  assert.equal(publisherState(null,null).status,"none");
  assert.equal(publisherState({publisher_status:"pending"},{status:"rejected"}).status,"rejected");
  assert.equal(publisherState(null,{status:"pending"}).approved,false);
});
test("Yayıncı profili ve doğrulanmış yönetici stüdyoya girebilir",()=>{
  assert.equal(publisherState({role:"publisher"},null).approved,true);
  assert.equal(publisherState({is_publisher:true},null).approved,true);
  assert.equal(publisherState(null,null,true).approved,true);
});
