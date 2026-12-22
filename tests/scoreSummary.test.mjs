import test from "node:test";
import assert from "node:assert/strict";
import {scoreSummary,firstSelection,scoreExplanation} from "../app/lib/scoreSummary.mjs";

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
test("Okur adaylık ile sıralamayı ve eksik yanıt verisini ayırt eder",()=>{
 const round={minimumMain:200,minimumOverall:300};
 const note=(m,d,r=round)=>scoreExplanation(m,d,r).join(" ");
 assert.match(note(10,390),/Yalnız genel puan/);
 assert.match(note(10,390),/yalnız asıl puan/);
 assert.match(note(1280,7),/1\.287 genel puan/);
 assert.match(note(1280,-10),/yerine --/);
 assert.doesNotMatch(note(1280,-10),/1\.270/);
 assert.match(note(199,null),/kontrol edilemedi/);
 assert.match(note(10,390,{minimumMain:50,minimumOverall:401}),/İki eşik/);
 assert.match(note(200,0),/Asıl puan eşiği/);
});
