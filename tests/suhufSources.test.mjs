import test from "node:test";
import assert from "node:assert/strict";
import {importFields} from "../app/lib/suhufSources.mjs";
test("Only known networks, explicit public placement and normalized links are imported",()=>{
 const input={network:"youtube",link:"https://www.youtube.com/watch?v=abc&si=q&utm_source=ad#test",member:"ignored"};
 const parsed=importFields(input);
 assert.equal(parsed.p_external,"https://www.youtube.com/watch?v=abc");
 assert.equal(parsed.p_public,false);
 assert.equal(parsed.member,undefined);
 assert.equal(importFields({...input,visibility:"public"}).p_public,true);
 for(const link of ["https://youtube.com.fake.invalid/x","javascript:alert(1)","https://oops@youtube.com/","https://reddit.com/"])assert.equal(importFields({...input,link}),null);
 assert.equal(importFields({...input,network:"constructor"}),null);
 assert.equal(importFields({...input,body:"x".repeat(20001)}),null);
});

import {placementPreview} from "../app/lib/suhufSources.mjs";
test("Aktarım örneği kaynak gizliliğine ve sekme sırasına uyar",()=>{
 for(const source of ["x","reddit","facebook","youtube"]){
   const page={visible:true,tabs:["posts",source]};
   assert.deepEqual(placementPreview(page,source,"both",true),page.tabs);
   assert.deepEqual(placementPreview(page,source,"only",true),[source]);
   assert.deepEqual(placementPreview(page,source,"draft",true),["draft"]);
   assert.deepEqual(placementPreview(page,source,"both",false),["draft"]);
   assert.deepEqual(placementPreview({...page,visible:false},source,"both",true),[]);
   assert.deepEqual(placementPreview({...page,tabs:["posts"]},source,"both",true),[]);
   assert.deepEqual(placementPreview({...page,tabs:[source]},source,"both",true),[source]);
 }
});
