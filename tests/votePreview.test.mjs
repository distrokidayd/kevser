import test from "node:test";
import assert from "node:assert/strict";
import {votePreview} from "../app/lib/votePreview.mjs";

const initial={positive:100,negative:100,previous:0,paid:0,factor:4};
test("Mühür katsayısı yalnızca katkı puanını değiştirir",()=>{
  const result=votePreview(initial,1,70);
  assert.equal(result.score,280);
  assert.equal(result.afterPositive,30);
  assert.equal(result.afterNegative,100);
});
test("Dünkü 50 bugün 60 olup 40'a indiğinde sadece 10 döner",()=>{
  const result=votePreview({...initial,positive:90,previous:60,paid:10},1,40);
  assert.equal(result.cost,-10);
  assert.equal(result.afterPositive,100);
});
test("Yön değiştirirken iki bakiye ayrı hesaplanır",()=>{
  for(const direction of [-1,1]){
    const r=votePreview({...initial,positive:60,negative:60,previous:-direction*80,paid:30},direction,50);
    assert.equal(r.refund,30);
    assert.equal(r.afterPositive,direction===1?10:90);
    assert.equal(r.afterNegative,direction===1?90:10);
  }
});
test("Yeni yönün hakkı bittiyse eski yöndeki iade kullanılamaz",()=>{
  assert.equal(votePreview({...initial,positive:30,negative:0,previous:70,paid:70},-1,1).allowed,false);
  for(const value of [0,1.5,101])assert.equal(votePreview(initial,1,value).allowed,false);
});
