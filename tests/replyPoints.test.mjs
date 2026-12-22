import test from "node:test";
import assert from "node:assert/strict";
import {replyPoints,scoreSummary} from "../app/lib/scoreSummary.mjs";
import {groupSeries,visibleReplies,rankedReplies} from "../app/lib/readerReplies.mjs";

function scores(status,score,childScore){
 const replies=visibleReplies([{id:"a",status,score},{id:"b",status:"active",root_reply_id:"a",score:childScore}],null);
 const ranked=rankedReplies([{contribution_id:"main",discussion_replies:replies}],"main");
 return [scoreSummary(1280,ranked),replyPoints(groupSeries(ranked)[0])];
}
test("Expanded answer shows separate main, overall, reply and thread scores",()=>{
 assert.deepEqual(scores("active",5,2),[{main:1280,overall:1287,display:1287},{direct:"5",thread:"7"}]);
 assert.deepEqual(scores("active",0,-10),[{main:1280,overall:1270,display:"--"},{direct:"–",thread:"-10"}]);
});
test("Removed root and unloaded scores cannot be confused with active votes",()=>{
 assert.deepEqual(scores("withdrawn",5,2),[{main:1280,overall:1282,display:1282},{direct:"–",thread:"2"}]);
 assert.deepEqual(replyPoints({score:10,overall:12},true),{direct:"…",thread:"…"});
 assert.deepEqual(replyPoints({score:0,overall:0}),{direct:"–",thread:"–"});
});
