import test from "node:test";
import assert from "node:assert/strict";
import {mergeImports,changeImport} from "../app/lib/suhufSources.mjs";
const item={key:"i-1",section:"x",network:"x",placement:"draft",published:false};
const others=[{key:"p-1",section:"posts",body:"Taslak"},{key:"i-2",section:"youtube",network:"youtube"}];
test("Refresh replaces only one source including its feed copies",()=>{
 const before=changeImport(others,item,"both");
 assert.equal(before.length,4);
 assert.deepEqual(mergeImports(before,[item,{section:"posts",key:"other"}],"x"),[item,...others]);
 assert.deepEqual(mergeImports(before,[],"x"),others);
});
test("Approval and withdrawal keep simultaneous local edits and remove duplicate placements",()=>{
 const both=changeImport([...others,item],item,"both");
 assert.deepEqual(changeImport(both,item,"draft"),[...others,item]);
 assert.deepEqual(changeImport(both,item,"removed"),others);
 assert.equal(changeImport(both,item,"only").length,3);
});
