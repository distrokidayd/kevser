import test from "node:test";
import assert from "node:assert/strict";
import {adminEditionLabel,catalogRows,draftKey} from "../app/lib/catalogDraft.mjs";

test("Separate translations have consistent seal and price labels and independent cover drafts",()=>{
 const book={title:"Devlet",author:"Platon",id:"1497"};
 const items=["1497-tr-b","1497-tr"].map(id=>({id,work_id:book.id,is_original:false,language:"tr"}));
 const names={tr:"Türkçe"};
 const rows=catalogRows(items,[book],[]);
 assert.deepEqual(rows.map(row=>row.id),["1497-tr","1497-tr-b"]);
 assert.notEqual(draftKey("owner",rows[0]),draftKey("owner",rows[1]));
 for(const row of rows){
   const seal={...book,id:row.id,original:false,language:"tr"};
   assert.equal(adminEditionLabel(row,names),adminEditionLabel(seal,names));
   assert.equal(adminEditionLabel(row,names),row.id+" · Devlet · Türkçe · Çeviri · Platon");
 }
});
test("Seal records and sample rows have explicit types",()=>{
 const row={id:"246-fa",title:"Rubailer",author:"Ömer Hayyam",language:"fa"};
 assert.match(adminEditionLabel({...row,original:true},{}),/Özgün/);
 assert.match(adminEditionLabel({...row,sample:true},{}),/Örnek/);
});
