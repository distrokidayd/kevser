import test from "node:test";
import assert from "node:assert/strict";
import {editionShelf} from "../app/lib/editionShelf.mjs";

test("Published covers stay ordered even if a translation has no visible entries",()=>{
 const r={edition:5,archive:[{edition:4},{edition:2},{edition:3}],threshold:75,waiting:60,remaining:15};
 const rows=[{edition:2,status:"active",score:1},{edition:3,status:"suspended",score:100},
             {edition:2,status:"active",score:25},{edition:4,status:"active",score:10}];
 const shelf=editionShelf(r,rows);
 assert.deepEqual(shelf.archive.map(b=>[b.number,b.list.map(i=>i.score)]),[[2,[25,1]],[3,[]],[4,[10]]]);
 assert.equal(shelf.current,5);
 assert.equal(shelf.progress.remaining,15);
 assert.equal(rows[0].score,1);
});
test("No duplicate published cover while the progress request refreshes",()=>{
 assert.equal(editionShelf(null,[]).current,2);
 const result=editionShelf({edition:3,threshold:60},[{edition:3,status:"active",score:1}]);
 assert.equal(result.current,4);
 assert.equal(result.progress,null);
});
