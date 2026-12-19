import test from "node:test";
import assert from "node:assert/strict";
import {classicState,mergeTrial} from "../app/lib/classicTrial.mjs";
const free={id:"246-en",price_kurus:0},paid={...free,price_kurus:12000};
test("Access is restricted until the priced edition is owned",()=>{
 assert.equal(classicState(paid,"pending").readable,false);
 assert.equal(classicState(paid,"owned").readable,true);
 assert.equal(classicState(free,"pending").group,"free");
 assert.equal(classicState(free,"owned").group,"owned");
 for(const price_kurus of [undefined,null,-1,"0"]){
  assert.equal(classicState({price_kurus},"pending").readable,false);
 }
});
test("Free conversion in preview neither duplicates nor changes the saved pending item",()=>{
 const row={edition_id:free.id,status:"pending",classic_editions:free};
 const selected=mergeTrial([row],[free],[free.id,free.id]);
 assert.equal(selected.length,1);
 assert.equal(selected[0].status,"owned");
 assert.equal(selected[0].trial,true);
 assert.equal(row.status,"pending");
 assert.deepEqual(mergeTrial([row],[free],[]),[row]);
 assert.deepEqual(mergeTrial([row],[paid],[free.id]),[row]);
});
