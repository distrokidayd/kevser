import test from "node:test";
import assert from "node:assert/strict";
import {selectionDemo} from "../app/lib/selectionDemo.mjs";
test("Overall score qualifies a contribution without raising its rank",()=>{
 assert.equal(selectionDemo(10,289).count,39);
 assert.equal(selectionDemo(10,289).selected.length,0);
 for(const net of [290,390]){
   const demo=selectionDemo(10,net);
   assert.equal(demo.count,40);
   assert.equal(demo.selected.length,20);
   assert.equal(demo.included,false);
 }
});
test("Main score wins ties by date and negative reply totals stay hidden",()=>{
 assert.equal(selectionDemo(200,0).included,true);
 assert.equal(selectionDemo(210,-90).sample.display,"--");
 assert.equal(selectionDemo(210,-90).included,true);
 assert.equal(selectionDemo(210,390).count,40);
});
