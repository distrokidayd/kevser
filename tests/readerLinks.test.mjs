import test from "node:test";
import assert from "node:assert/strict";
import {sourceLink,contributionSuffix,findContribution} from "../app/lib/readerLinks.mjs";
const id="00000000-0000-4000-8000-000000000001",hash="#okur-katkisi-"+id;
const row={id,status:"active",origin:"246-en",edition:2};
test("Author feed preserves the original language edition and published issue",()=>{
 const link=sourceLink("tr","246",row);
 assert.equal(link,"/tr/books/eser/246?baski=246-en&yayin=2&katki="+id);
 assert.equal(contributionSuffix({yayin:"2",katki:id}),"?yayin=2"+hash);
 assert.equal(contributionSuffix({yayin:"2"}),"#yayinda-2");
 assert.equal(contributionSuffix({katki:"not-an-id"}),"");
 assert.equal(contributionSuffix({katki:id}),hash);
});
test("Only active matches open, in the requested published issue or current carousel",()=>{
 const found=findContribution(hash,"?yayin=2",[],[row,{edition:3}]);
 assert.deepEqual(found.parent.list,[row]);
 assert.equal(found.row,row);
 assert.equal(findContribution(hash,"?yayin=3",[],[row]).missing,true);
 assert.equal(findContribution(hash,"",[{...row,status:"suspended"}],[]).missing,true);
 assert.equal(findContribution("#katki-yaz","",[],[]),null);
 assert.equal(findContribution(hash,"",[{}, {}, {}, {},{id,status:"active"}],[]).offset,3);
});
