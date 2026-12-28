import test from "node:test";
import assert from "node:assert/strict";
import {publicationExample,samplePublicAddress} from "../scripts/publicationExample.mjs";

test("K09 uses the site address for one exact publication, not an event URL",()=>{
 const current=publicationExample();
 assert.equal(samplePublicAddress({...current,canonicalUrl:"https://other.invalid/"},current),
   "https://example.invalid/tr/books/ornek/suda-kalan-gok/en");
 for(const key of ["publicationId","publisherId","workId","translationId","editionId","language"]){
  assert.equal(samplePublicAddress({...current,[key]:"different"},current),null,key);
 }
});
test("K09 hides withdrawn, expired and unverified publications even on delayed events",()=>{
 const published=publicationExample();
 for(const row of [null,{...published,status:"withdrawn",canonicalUrl:null},
   {...published,rightsActive:false},{...published,rightsActive:undefined},{...published,status:"draft"}]){
  assert.equal(samplePublicAddress(published,row),null);
  assert.equal(samplePublicAddress(row,published),null);
 }
 assert.equal(samplePublicAddress(published,{...published,canonicalUrl:"/tr/profile"}),null);
});
