import test from "node:test";
import assert from "node:assert/strict";
import {studioFilename,studioEdition} from "../app/lib/studioDrafts.mjs";
test("Studio distinguishes same-language editions and ignores source URLs",()=>{
 const record={id:"246",language:"en",edition:"https://example.org/source"};
 assert.equal(studioEdition(record),"246-en");
 assert.equal(studioEdition({...record,editionId:"246-en-b"}),"246-en-b");
 for(const editionId of ["246-fa","12-en","246-en-../","246-eng"])
   assert.throws(()=>studioEdition({...record,editionId}));
});
test("Export names distinguish versions without exposing local file IDs",()=>{
 const meta={filename:"246.epub",edition:"246-en-b"};
 assert.equal(studioFilename(meta),"246-en-b-duzenlenmis.epub");
 assert.equal(studioFilename({...meta,version:"01234567-89ab"}),"246-en-b-surum-01234567.epub");
 assert.equal(studioFilename({filename:"Şiir.EPUB",edition:"file-uuid"}),"Şiir-duzenlenmis.epub");
});
