import test from "node:test";
import assert from "node:assert/strict";
import {translationGroups} from "../app/lib/translationGroups.mjs";
const edition="1497-grc";
const base={edition,id:"one",source:"λόγος",section:"I",language:"Türkçe",translation:"Söz"};
test("Aynı bölüm ve kaynak yan yana gelir, başka eser ve eksik taslak karışmaz",()=>{
 const groups=translationGroups(edition,[base,{...base,id:"wrong",edition:"246-fa"},{...base,id:"two",section:"II"},{...base,id:"three",source:"ἄλλος"}],
 [{id:"draft",draft:{...base,source:" λόγος ".normalize("NFD"),translation:"Akıl"}},{id:"same",draft:{...base,translation:"Akıl"}},{id:"empty",draft:{...base,language:""}}]);
 assert.equal(groups.length,3);
 assert.deepEqual(groups[0].rows.map(r=>[r.id,r.local]),[["draft",true],["one",false]]);
 assert.equal(translationGroups(edition,[base])[0].rows.length,1);
});
