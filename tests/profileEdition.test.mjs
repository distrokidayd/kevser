import test from "node:test";
import assert from "node:assert/strict";
import {matchesBookEdition,pinEdition,editionSection,editionSuffix} from "../app/lib/editionReturn.mjs";
import {saveWritten,writtenIndex} from "../app/lib/writtenDrafts.mjs";
import {saveVersion,draftIndex,blank} from "../app/lib/translationShelf.mjs";
import {mediaEntry,slotKey} from "../app/lib/mediaSlot.mjs";
const catalog=[{id:"246",title:"Rubailer",edition:"https://example.org/record"}];
test("Profile retains the separate edition across written, audio and translation drafts",()=>{
 const map=new Map();
 const s={get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 const fields={kind:"Şerh",title:"Gül",otherKind:"",language:"Türkçe",summary:"",scope:"all",ranges:[],section:""};
 for(const id of ["246-tr","246-tr-b"]){
   const version=saveWritten(s,"member",id,{...fields,body:"Gül",links:[]},[]);
   saveVersion(s,"kevser-ceviri-taslagi:"+id,"member",{...blank(),translation:"Metin"});
   const row=mediaEntry(slotKey("member",id,2),{name:"test.wav",blob:new Blob(["test"],{type:"audio/wav"}),savedAt:11,version,fields},"member",catalog);
   assert.equal(row.edition,id);
 }
 assert.deepEqual(writtenIndex(s,"member",catalog).map(r=>r.edition).sort(),["246-tr","246-tr-b"]);
 assert.deepEqual(draftIndex(s,"member",catalog).map(r=>r.editionId).sort(),["246-tr","246-tr-b"]);
});
test("Copy and draft links retain the tab and fragment alongside the edition",()=>{
 for(const id of ["246-tr","246-tr-b"]){
   const path="/tr/books/omerhayyam/rubailer/tr"+editionSuffix("246","tr",id);
   const url=new URL(editionSection(pinEdition(path,id),"?sekme=ceviriler#taslak-1"),"https://example.org");
   assert.equal(url.searchParams.get("baski"),id);
   assert.equal(url.searchParams.get("sekme"),"ceviriler");
   assert.equal(url.hash,"#taslak-1");
 }
});
test("Yalnız aynı eser ve dilin geçerli baskı koduna alternatif sunulur",()=>{
 for(const id of ["246-tr","246-tr-a","246-tr-b-2"])assert.ok(matchesBookEdition("246","tr",id));
 for(const id of ["246-trx","246-en","99-tr","246-tr-","246-tr-?","",null,["246-tr"]])
   assert.equal(matchesBookEdition("246","tr",id),false);
});
