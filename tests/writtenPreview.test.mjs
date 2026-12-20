import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {replyPages} from "../app/lib/replyPages.mjs";

test("The confirmation preview preserves the same 180-word boundaries as the editor",()=>{
 const html=readFileSync(new URL("../public/kevser/katki.html",import.meta.url),"utf8");
 assert.match(html,/function split7\(text\)[\s\S]*?count===180/);
 for(const size of [1,179,180,181,360,361,12000]){
   const text="  "+Array.from({length:size},(_,i)=>["Gül","花","🌿","گل"][i%4]).join("  \r\n\t")+" ";
   const pages=replyPages(text,180);
   assert.equal(pages.length,Math.ceil(size/180));
   assert.equal(pages.join(""),text);
   for(const page of pages.slice(0,-1))assert.equal(page.trim().split(/\s+/u).length,180);
 }
});

import {submissionMatches} from "../app/lib/writtenDrafts.mjs";
test("Yazılı katkı ve çeviri önerisi yalnız formu açan hesaptan gönderilir",()=>{
 assert.equal(submissionMatches("a",{member:"a"}),true);
 for(const body of [null,{}, {member:"b"},{member:["a"]},{draft:{member:"a"}}])
   assert.equal(submissionMatches("a",body),false);
 assert.equal(submissionMatches(null,{member:null}),false);
});
