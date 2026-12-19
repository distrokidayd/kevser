import test from "node:test";
import assert from "node:assert/strict";
import {previewShelf} from "../app/lib/catalogDraft.mjs";

const rows=[
 {work_id:"246",id:"246-en",price_kurus:0},
 {work_id:"246",id:"246-en-b",price_kurus:2500},
 {work_id:"1497",id:"1497-en",price_kurus:5500},
 {work_id:"1497",id:"1497-grc",is_original:true,price_kurus:0},
 {sample:true,id:"popular-a",price_kurus:100},
 {sample:true,id:"popular-b",price_kurus:200}
].map(row=>Object.freeze(row));
test("Only the selected edition changes and the original view restores the catalogue",()=>{
 const draft={price:0,url:"blob:local"};
 const shown=previewShelf(rows,rows[1],draft);
 assert.deepEqual(shown.map(c=>c.row.id),["246-en-b","1497-grc"]);
 assert.deepEqual(shown.map(c=>c.url),["blob:local",null]);
 assert.equal(shown[0].price,0);
 assert.equal(previewShelf(rows,rows[1],null)[0].price,2500);
 assert.equal(draft.url,"blob:local");
});
test("Sample shelf stays separate and invalid prices are not free",()=>{
 const shown=previewShelf(rows,rows[5],{price:null,url:null});
 assert.deepEqual(shown.map(c=>c.price),[null,100]);
 assert.ok(shown.every(c=>c.row.sample));
});
