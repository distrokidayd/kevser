import test from "node:test";
import assert from "node:assert/strict";
import {visibleReplies,groupSeries} from "../app/lib/readerReplies.mjs";
test("withdrawn roots preserve only visible continuations and never reveal the original",()=>{
 const root={status:"withdrawn",id:"a",created_at:"2026-01-01",user_id:"secret",content:"secret",author_answer:"secret",score:77};
 const child={id:"b",status:"active",root_reply_id:"a",score:5,content:"ok"};
 assert.deepEqual(visibleReplies([root],"secret"),[]);
 const rows=visibleReplies([root,child],null);
 assert.equal(JSON.stringify(rows).includes("secret"),false);
 assert.equal(groupSeries(rows)[0].overall,5);
 assert.deepEqual(visibleReplies([{...root,status:"suspended"},child],null),[]);
 assert.deepEqual(visibleReplies([root,{...child,status:"withdrawn"}],null),[]);
});
