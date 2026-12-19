import test from "node:test";
import assert from "node:assert/strict";
import {replyPages} from "../app/lib/replyPages.mjs";
test("Long reply previews preserve all text, spaces and scripts",()=>{
 const text="  Merhaba 🌿\n dünya  ".repeat(250);
 const pages=replyPages(text);
 assert.equal(pages.length,3);
 assert.equal(pages.join(""),text);
 assert.equal(replyPages("a ".repeat(250)).length,1);
 assert.equal(replyPages("a ".repeat(251)).length,2);
 assert.deepEqual(replyPages(""),[""]);
});
