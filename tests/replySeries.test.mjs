import test from "node:test";
import assert from "node:assert/strict";
import {nominationSummary,publicReply,rankedReplies,groupSeries} from "../app/lib/readerReplies.mjs";
test("Replies keep direct rank and continuations stay chronological within their own series",()=>{
 const rows=[{id:"one",score:5},{id:"two",score:6},
 {id:"a",root_reply_id:"one",score:-3,created_at:"2026-12-10"},
 {id:"b",root_reply_id:"one",score:5,created_at:"2026-12-11"},
 {id:"out",root_reply_id:"one",status:"suspended",score:500},
 {id:"missing",root_reply_id:"absent",score:80}].map(publicReply);
 const groups=groupSeries(rankedReplies([{contribution_id:"main",discussion_replies:rows}],"main"));
 assert.deepEqual(groups.map(g=>[g.id,g.overall]),[["two",6],["one",7]]);
 assert.deepEqual(groups[1].series.map(r=>r.id),["a","b"]);
});
test("Dizi önerisi yalnız değişen yanıtların sahiplerini birer kez sayar",()=>{
 const rows=[{id:1,user_id:"a",author_nomination:true},{id:2,user_id:"b"},{id:3,user_id:"a"}];
 assert.deepEqual(nominationSummary(rows,new Set([1]),"b"),{added:0,removed:0,notify:0});
 assert.deepEqual(nominationSummary(rows,new Set([2,3]),"b"),{added:2,removed:1,notify:1});
 assert.deepEqual(nominationSummary(rows,new Set([1,2,3]),"b"),{added:2,removed:0,notify:1});
});
