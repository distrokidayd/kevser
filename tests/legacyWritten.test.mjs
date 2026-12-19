import test from "node:test";
import assert from "node:assert/strict";
import {copyToWritten} from "../app/lib/legacyWritten.mjs";
import {readWritten,writtenList} from "../app/lib/writtenDrafts.mjs";
const map=new Map();
const storage={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
const passage={edition:"246-en-b",section:"1. bölüm · A very long chapter title",quote:"A rose"};
test("Copying older drafts preserves the complete section and quote without replacing other work",()=>{
 const draft={kind:"Makale",text:"Gül ".repeat(1400),passage};
 const id=copyToWritten(storage,"a",passage.edition,draft);
 const row=readWritten(storage,"a",passage.edition,id,[]);
 assert.equal(row.otherKind,"Makale");
 assert.ok(row.body.includes(passage.section)&&row.body.includes(passage.quote)&&row.body.endsWith(draft.text));
 assert.ok(row.section.length<=20);
 assert.equal(readWritten(storage,"b",passage.edition,id,[]),null);
 copyToWritten(storage,"a",passage.edition,{...draft,text:"Başka"});
 assert.equal(writtenList(storage,"a",passage.edition).length,2);
});
test("Unrelated editions cannot receive a passage",()=>{
 assert.throws(()=>copyToWritten(storage,"a","246-en",{passage,kind:"Şerh",text:"Gül"}));
});
