import test from "node:test";
import assert from "node:assert/strict";
import {cardPreview,writtenCardPreview} from "../app/lib/cardPreview.mjs";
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

test("Ayrıntılı taslak kartı seçili tür ve özeti kullanır, tam metni korur",()=>{
 const fields=Object.freeze({p_title:"Zaman",p_content:"Uzun metin. ".repeat(600),p_summary:"Kısa not",p_category:"Gerçeği bildirme"});
 assert.deepEqual(writtenCardPreview(fields),{heading:"Zaman",copy:"Kısa not",kind:"Gerçeği bildirme"});
 const preview=writtenCardPreview({...fields,p_summary:""});
 assert.equal(preview.copy,cardPreview({title:fields.p_title,content:fields.p_content}).copy);
 assert.ok(preview.copy.endsWith("…"));
 assert.equal(fields.p_content.length,7200);
});

test("Profil dilinde kart, özgün başlığı korur ve çevrilmemiş özeti çeviriye karıştırmaz",()=>{
 const source={title:"Gül",summary:"Kısa özet",content:"Tam yazı"};
 assert.deepEqual(cardPreview(source,"The rose opens."),{heading:"Gül",copy:"The rose opens."});
 assert.deepEqual(cardPreview(source," "),{heading:"Gül",copy:"Kısa özet"});
 assert.deepEqual(cardPreview({content:"Gül"},"The rose\nIn spring"),{heading:"The rose",copy:"In spring"});
 assert.equal(cardPreview(source,"Rose ".repeat(200)).copy.endsWith("…"),true);
 assert.equal(source.content,"Tam yazı");
});
