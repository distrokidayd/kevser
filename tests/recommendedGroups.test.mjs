import test from "node:test";
import assert from "node:assert/strict";
import {recommendedGroups} from "../app/lib/roundImpact.mjs";

test("İlk yanıtı önerilmeyen dizide yalnız önerilen devamlar gösterilir",()=>{
 const a={id:"a1",root:"a"},b={id:"b"},c={id:"a2",root:"a"},d={id:"b1",root:"b"};
 const input=[a,b,c,d];
 assert.deepEqual(recommendedGroups(input),[
   {id:"a",hasRoot:false,rows:[a,c]},
   {id:"b",hasRoot:true,rows:[b,d]}
 ]);
 assert.deepEqual(input,[a,b,c,d]);
 assert.deepEqual(recommendedGroups([d,b])[0].rows,[b,d]);
 assert.deepEqual(recommendedGroups([]),[]);
});

import {replyReview} from "../app/lib/roundImpact.mjs";
test("Yönetim özeti yalnız ilk yanıtı önerilmeyen devamların ana katkı sırasını verir",()=>{
 const entries=[
   {recommendedReplies:[{id:"a",root:"r"},{id:"b",root:"r"},{id:"c",root:"q"}]},
   {recommendedReplies:[{id:"child",root:"main"},{id:"main",root:null}]},
   {},
   {recommendedReplies:[{id:"first"},{id:"second",root:"other"}]}
 ];
 const original=structuredClone(entries);
 assert.deepEqual(replyReview(entries),{total:7,continuations:4,ranks:[1,4]});
 assert.deepEqual(entries,original);
 assert.deepEqual(replyReview([]),{total:0,continuations:0,ranks:[]});
});
