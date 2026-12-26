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

import {passageToWritten} from "../app/lib/legacyWritten.mjs";
test("Misafir alıntısı kaydedilmeden sayfalı forma aktarılır",()=>{
 const before=storage.length;
 const draft=passageToWritten(passage.edition,{kind:"Makale",text:"Deneme",passage});
 assert.equal(storage.length,before);
 assert.equal(draft.kind,"Diğer");
 assert.equal(draft.otherKind,"Makale");
 assert.ok(draft.body.includes("A rose")&&draft.body.endsWith("Deneme"));
 assert.equal(draft.scope,"other");
 assert.ok(draft.section.length<=20);
 assert.deepEqual(draft.links,[]);
 assert.throws(()=>passageToWritten("246-fa",{kind:"Şerh",text:"Metin",passage}));
});

test("Alıntılı hızlı yazıda okuma dili korunur ve başka hesabın taslağına aktarılmaz",()=>{
 const entry={kind:"Şerh",text:"Rosa",passage,readingLanguage:"Latina"};
 const id=copyToWritten(storage,"latin",passage.edition,entry);
 const saved=readWritten(storage,"latin",passage.edition,id,[]);
 assert.equal(saved.language,"Latina");
 assert.ok(saved.body.includes(passage.quote));
 assert.equal(readWritten(storage,"other",passage.edition,id,[]),null);
 assert.equal(passageToWritten(passage.edition,{...entry,readingLanguage:"فارسی"}).language,"فارسی");
 assert.equal(passageToWritten(passage.edition,{...entry,readingLanguage:"?"}).language,"Türkçe");
});

import {commentFile,readCommentFile,saveComment,commentDrafts,validCommentLanguage} from "../app/lib/commentDrafts.mjs";
import {readingPlan} from "../app/lib/readingLanguage.mjs";
import {languageNames} from "../app/lib/languageNames.mjs";
test("Hızlı yorum dili dosyada ve sürümlerde korunur, aynı dile çeviri aranmaz",()=>{
 const entry={edition:passage.edition,kind:"Yorum",text:"Rosa",passage};
 const latin={...entry,language:"Latina"};
 for(const draft of [entry,latin])assert.deepEqual(readCommentFile(commentFile(draft),entry.edition),draft);
 const first=saveComment(storage,"reader",latin);
 assert.notEqual(first,saveComment(storage,"reader",{...entry,language:"Italiano"}));
 assert.equal(commentDrafts(storage,"reader",entry.edition).find(r=>r.version===first).language,"Latina");
 for(const language of ["auto",null,"",{},["English"]]){
   assert.equal(validCommentLanguage(language),false);
   assert.throws(()=>commentFile({...entry,language}));
 }
 const row={type:"commentary",id:"demo",content:entry.text,source_language:latin.language};
 assert.deepEqual(readingPlan(row,"la",languageNames),{source:"la",to:"la",lookup:false});
 assert.equal(readingPlan(row,"Türkçe",languageNames).lookup,true);
});

import {quickCommentScope} from "../app/lib/commentDrafts.mjs";
test("Hızlı yorum oturum, baskı, kitap ve deneme değişiminde ayrılır",()=>{
 const base={isLoaded:true,userId:"a",sessionId:"s",bookSlug:"rubailer",editionKey:"246-fa"};
 const key=patch=>quickCommentScope({...base,...patch});
 for(const patch of [{isLoaded:false},{userId:null},{sessionId:null},{editionKey:""},{bookSlug:""}])
   assert.equal(key(patch),null);
 const guest=key({userId:null,sessionId:null});
 assert.ok(guest);
 assert.equal(key({showTranslations:true}),key({}));
 assert.equal(new Set([guest,key({}),key({sessionId:"s2"}),key({userId:"b"}),key({editionKey:"246-en"}),
    key({bookSlug:"other"}),key({sample:true}),key({trialVotes:true})]).size,8);
});
