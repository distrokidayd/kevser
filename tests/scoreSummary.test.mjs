import test from "node:test";
import assert from "node:assert/strict";
import {scoreSummary,firstSelection} from "../app/lib/scoreSummary.mjs";

test("Net replies count once and a negative delta stays in the raw total",()=>{
  assert.deepEqual(scoreSummary(1280,[{id:1,score:5},{id:2,score:2},{id:2,score:2},{id:3,status:"suspended",score:90}]),{main:1280,overall:1287,display:1287});
  assert.deepEqual(scoreSummary(1280,[{score:-10}]),{main:1280,overall:1270,display:"--"});
  assert.equal(scoreSummary(0,[]).display,"--");
});

test("40 eligible out of 90, no ranking advantage for overall score",()=>{
  const rows=Array.from({length:89},(_,id)=>({id,main:id<39?200:1,overall:id===0?800:1,created_at:new Date(id*1000).toISOString()}));
  assert.equal(firstSelection([...rows,rows[0]]).selected.length,0);
  rows.push({id:89,main:10,overall:400});
  const result=firstSelection(rows);
  assert.equal(result.count,40);
  assert.deepEqual(result.selected.map(r=>r.id),Array.from({length:20},(_,i)=>38-i));
  assert.equal(firstSelection(rows,{minimumMain:201,minimumOverall:400}).count,2);
});
