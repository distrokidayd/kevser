import test from "node:test";
import assert from "node:assert/strict";
import {cardPreview} from "../app/lib/cardPreview.mjs";
test("Older entries preserve the first line and the remaining text",()=>{
 assert.deepEqual(cardPreview({content:"  İlk satır  \r\n\r\nİkinci satır  "}),{heading:"İlk satır",copy:"İkinci satır"});
 const text="Her bahar yeniden açan güle bakarken insan kendi vaktini nasıl ölçer?";
 const {heading,copy}=cardPreview({content:text});
 assert.equal(heading+" "+copy,text);
 assert.ok(heading.length<=60);
});
test("Long entries are bounded on cards without cutting the original or Unicode pairs",()=>{
 const row={title:"Gül",summary:"  ",content:"🌹".repeat(20000)};
 const p=cardPreview(row);
 assert.equal(p.copy,"🌹".repeat(420)+"…");
 assert.equal(row.content.length,40000);
 assert.equal(cardPreview({...row,summary:"Kısa bilgi"}).copy,"Kısa bilgi");
 assert.equal(cardPreview({content:"a".repeat(180)}).copy.length,180);
});
test("Media notes and reader captions survive separately from the player",()=>{
 for(const type of ["image","video","audio"]){
   assert.deepEqual(cardPreview({type,content:"12. rubai\n\nİkinci dizeye dikkat."}),{heading:"12. rubai",copy:"İkinci dizeye dikkat."});
   assert.equal(cardPreview({type,title:"Vakit",content:"Örnek not"}).copy,"Örnek not");
 }
});
