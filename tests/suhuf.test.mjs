import test from "node:test";
import assert from "node:assert/strict";
import {pageInput,shiftTab} from "../app/lib/suhuf.mjs";
const page={handle:"kollektif",name:"Kollektif",tabs:["works","posts"],hidden:[],theme:"night",visible:false,two:true,revision:1,bio:""};
test("Suhuf settings use an allowlist and never accept another owner",()=>{
 assert.equal(pageInput({...page,member:"other"}).member,undefined);
 for(const variant of [{tabs:["posts","posts"]},{tabs:["secret"]},{handle:"../other"},{hidden:["*"]},{visible:1}]){
   assert.equal(pageInput({...page,...variant}),null);
 }
 assert.deepEqual(shiftTab(page.tabs,"posts",-1),["posts","works"]);
 assert.deepEqual(page.tabs,["works","posts"]);
});
