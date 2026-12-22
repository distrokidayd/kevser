import test from "node:test";
import assert from "node:assert/strict";
import {resolveEdition,editionSuffix,editionDetail,editionReturn} from "../app/lib/editionReturn.mjs";

const rows=["246-tr-b","246-tr","246-fa","99-tr"].map(id=>{
 const [work_id,language]=id.split("-");
 return {work_id,language,id};
});
test("Legacy URLs stay stable and each translation has its own book and sign-in return",()=>{
 assert.equal(resolveEdition(rows,"246","tr").id,"246-tr");
 assert.equal(resolveEdition(rows,"246","tr","246-tr-b").id,"246-tr-b");
 assert.equal(editionSuffix("246","tr","246-tr"),"");
 assert.equal(editionReturn("/tr"+editionSuffix("246","tr","246-tr-b")),"/tr?baski=246-tr-b&islem=kitaplik#baski-secimi");
 assert.notEqual(editionDetail(rows,rows[0]),editionDetail(rows,rows[1]));
 assert.equal(editionDetail(rows,rows[2]),"");
});
test("An invalid edition parameter never silently switches edition",()=>{
 for(const invalid of ["99-tr","246-fa","missing",["246-tr"],""])
   assert.equal(resolveEdition(rows,"246","tr",invalid),undefined);
});
