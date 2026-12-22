import test from "node:test";
import assert from "node:assert/strict";
import {linkedSummary} from "../app/lib/scoreSummary.mjs";
test("Linked scores include continuations once, never multiplying replies",()=>{
 const row={score:1280,linkedTotals:{count:1,delta:7}};
 assert.deepEqual(linkedSummary(row),{count:1,display:1287});
 for(const delta of [0,-10])assert.equal(linkedSummary({...row,linkedTotals:{count:1,delta}}).display,"--");
});
test("Missing linked counts never imply zero",()=>{
 assert.equal(linkedSummary({score:10}),null);
 assert.equal(linkedSummary({score:10,linkedTotals:{delta:4}}),null);
});
