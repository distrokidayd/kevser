import test from "node:test";
import assert from "node:assert/strict";
import {localStudioEdition,latestLocalDraft} from "../app/lib/studioDrafts.mjs";
test("Local EPUB matching uses the complete original bytes, not the file name",async()=>{
 const source=new File(["same"],"my.epub");
 const first=await localStudioEdition(source);
 assert.match(first,/^file-[a-f0-9]{64}$/);
 assert.equal(first,await localStudioEdition(new File([source],"renamed.epub")));
 assert.notEqual(first,await localStudioEdition(new File(["sAme"],source.name)));
 assert.equal(await latestLocalDraft(null,first),null);
 assert.equal(await latestLocalDraft("user","file-old-uuid"),null);
});
