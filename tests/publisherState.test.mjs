import test from "node:test";
import assert from "node:assert/strict";
import {publisherState} from "../app/lib/publisherState.mjs";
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
