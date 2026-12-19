import test from "node:test";
import assert from "node:assert/strict";
import {submitVoteOnce,voteReceipt,votePreview,voteLimit,readPoints} from "../app/lib/votePreview.mjs";

const initial={positive:100,negative:100,previous:0,paid:0,factor:4};
test("Elle puan girişinde yalnız 1–100 arası tam değer kabul edilir",()=>{
  for(let n=1;n<=100;n++)assert.equal(readPoints(String(n)),n);
  for(const input of ["","0","-2","1.5","1e2","101","1000"," 3","8x"])assert.equal(readPoints(input),null);
});
test("En yüksek seçim mevcut oyu, yönü ve ortak bakiyeyi gözetir",()=>{
  for(const direction of [1,-1])for(const previous of [-100,-70,0,70,100])
    for(const positive of [0,15,30,100]){
      const data={...initial,previous,positive,negative:100-positive,paid:0};
      const limit=voteLimit(data,direction);
      assert.equal(votePreview(data,direction,limit).allowed,limit>0);
      assert.equal(votePreview(data,direction,limit+1).allowed,false);
    }
  assert.equal(voteLimit({...initial,previous:70,paid:70,positive:10},1),80);
});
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
test("Oy makbuzu ağırlıklı oyu günlük kalan haklardan ayırır",()=>{
 assert.match(voteReceipt({score:280,positive:30,negative:100},false),/Katkı.*\+280.*30 olumlu, 100 olumsuz/);
 assert.match(voteReceipt({score:-20,positive:30,negative:80},true),/Yanıt.*-20.*30 olumlu, 80 olumsuz/);
 assert.equal(voteReceipt({},true),"Oyunuz kaydedildi.");
});
test("Kayıp onay ve değişen bakiye yalnızca tekrar okunur",async()=>{
 for(const flag of ["uncertain","refresh"]){
   const calls=[];
   const result=await submitVoteOnce(async request=>{
     calls.push(request);
     if(request.value)throw Object.assign(Error(),{[flag]:true});
     return {...initial,previous:70,positive:30};
   },{value:70,expected:initial});
   assert.deepEqual(calls,[{value:70,expected:initial},{}]);
   assert.equal(result.balance.positive,30);
   assert.match(result.message,flag==="uncertain"?/gerekmiyor/:/yeniden onaylayın/);
 }
});
test("Bakiye doğrulanamazsa eski haklarla onay kapatılır",async()=>{
 let calls=0;
 const result=await submitVoteOnce(async()=>{calls++;throw Object.assign(Error(),{uncertain:true})},{value:-15});
 assert.equal(result.balance,null);
 assert.equal(calls,2);
 assert.deepEqual(await submitVoteOnce(async()=>({score:5}),{value:5}),{result:{score:5}});
 await assert.rejects(submitVoteOnce(async()=>{throw Error("Kapalı")},{value:1}),/Kapalı/);
});
