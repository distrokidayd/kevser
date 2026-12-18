import {test} from "node:test";
import assert from "node:assert/strict";
import {cardWindow,currentWindow,shiftCards,swipeDirection} from "../app/lib/readerCarousel.mjs";

for(const total of [4,5,6,7,67,68,69]){
 test(total+" katkıda ileri ve geri tur eksiksiz ve tekrarsız",()=>{
   const ids=Array.from({length:total},(_,i)=>i+1);
   const first=cardWindow(total,2);
   let w=first,forward=[],reverse=[];
   for(let i=0;i<Math.ceil(total/3);i++){
     forward.push(...ids.slice(w.from,w.end));
     w=shiftCards(w,1);
   }
   assert.deepEqual(forward,ids);
   assert.deepEqual(w,first);
   for(let i=0;i<Math.ceil(total/3);i++){
     w=shiftCards(w,-1);
     reverse.unshift(...ids.slice(w.from,w.end));
   }
   assert.deepEqual(reverse,ids);
   assert.equal(w.from,0);
   assert.equal(w.end,total%3||3);
   assert.deepEqual(shiftCards(w,-1),cardWindow(total,2,total-3));
   assert.deepEqual(shiftCards(shiftCards(first,-1),1),first);
 });
}
test("68/3 geri gidince 68/65–68, ileri gidince 68/3–6",()=>{
 const first=cardWindow(68,2);
 const last=shiftCards(first,-1);
 assert.deepEqual(last,cardWindow(68,2,65));
 assert.deepEqual(shiftCards(first,1),cardWindow(68,2,3));
 assert.deepEqual(shiftCards(shiftCards(last,-1),1),last);
 assert.deepEqual(currentWindow(last,68,3),cardWindow(68,3));
 assert.deepEqual(currentWindow(last,12,2),cardWindow(12,2));
});
test("Az katkıda veya yatay kaydırma olmadan kartlar değişmez",()=>{
 for(const n of [0,1,2,3]){
   const s=cardWindow(n,2);
   for(const d of [-1,1])assert.deepEqual(shiftCards(s,d),s);
 }
 const point=(clientX,clientY,identifier=1)=>({clientX,clientY,identifier});
 const a=point(100,100);
 assert.equal(swipeDirection(a,point(40,90)),1);
 assert.equal(swipeDirection(a,point(167,95)),-1);
 for(const b of [null,point(120,105),point(160,210),point(160,100,2)])
    assert.equal(swipeDirection(a,b),0);
});
