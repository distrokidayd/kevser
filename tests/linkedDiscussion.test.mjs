import test from "node:test";
import assert from "node:assert/strict";
import {originDiscussion} from "../app/lib/readerLinks.mjs";
const editions=[{id:"246-fa",work_id:"246",language:"fa"},{id:"246-en-b",work_id:"246",language:"en"},{id:"1497-en",work_id:"1497",language:"en"}];
const id="cfb6e7cb-3635-44e1-b888-8bc638606e2b";
const link=(origin,anchor=id)=>originDiscussion({id:anchor,origin},"246-fa",editions,"tr",(lang,work,language,edition)=>"/"+lang+"/"+work+"/"+language+"?baski="+edition);
test("Linked contributions open the exact source edition and contribution",()=>{
 assert.equal(link("246-en-b"),"/tr/246/en?baski=246-en-b#okur-katkisi-"+id);
});
test("No cross-work, unknown, unlinked or malformed target",()=>{
 for(const origin of [null,"246-fa","missing","1497-en"])assert.equal(link(origin),null);
 assert.equal(link("246-en-b","broken"),null);
});

import {readerDestination,findContribution,sourceLink} from "../app/lib/readerLinks.mjs";
test("Aynı dilde ikinci çeviri, arşiv numarası ve katkı adresi birlikte korunur",()=>{
 const row={id,origin:"246-en-b",edition:3,status:"active"};
 const source=new URL(sourceLink("tr","246",row),"https://example.invalid");
 const params=Object.fromEntries(source.searchParams);
 const base="/tr/books/omerhayyam/rubailer/en";
 const expected=base+"?baski=246-en-b&yayin=3#okur-katkisi-"+id;
 for(const path of [base,base+"?baski=246-en-b"]){
   const target=readerDestination(path,params.baski,params);
   assert.equal(target,expected);
   assert.equal(originDiscussion(row,"246-fa",editions,"tr",()=>path),target);
   const url=new URL(target,source);
   assert.equal(findContribution(url.hash,url.search,[],[row]).row,row);
   assert.equal(findContribution(url.hash,url.search,[],[{...row,edition:2}]).missing,true);
 }
 assert.equal(readerDestination(base,"246-en-b",{yayin:"3"}),base+"?baski=246-en-b#yayinda-3");
 assert.equal(readerDestination(base,"246-en-b",{}),base+"?baski=246-en-b");
});
