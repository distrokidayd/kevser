import test from "node:test";
import assert from "node:assert/strict";
import {catalogReaderBook,readingPositionKey,makePassage,takePassage,contributionText} from "../app/lib/passageDraft.mjs";
const catalog=[{id:"246",language:"en",edition:"https://example.org/record"}];
const ed={id:"246-en-b",work_id:"246",source_ref:"246",language:"en",source_kind:"catalog",price_kurus:0};
test("Reading position and selected text belong to the specific edition",()=>{
 const book=catalogReaderBook(catalog,"246",ed);
 assert.equal(book.edition,catalog[0].edition);
 assert.equal(readingPositionKey(catalog[0]),"kevser-sayfa-246");
 assert.equal(readingPositionKey(book),"kevser-sayfa-246-en-b");
 const selection=makePassage(book,{title:"X"},0,"Rose");
 let value=JSON.stringify(selection);
 const storage={getItem:()=>value,removeItem:()=>{value=null}};
 assert.equal(takePassage(storage,"246-en"),null);
 assert.deepEqual(takePassage(storage,"246-en-b"),selection);
 assert.match(contributionText(selection,"Şerh","Gül"),/\(EN\)/);
});
test("Only matching public catalogue files are used by the inline reader",()=>{
 for(const changes of [{language:"fa"},{work_id:"1"},{source_ref:"1"},{source_kind:"private"},{price_kurus:1}])
   assert.equal(catalogReaderBook(catalog,"246",{...ed,...changes}),null);
 assert.equal(catalogReaderBook(catalog,"246",null),null);
});
