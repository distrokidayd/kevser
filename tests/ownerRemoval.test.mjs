import test from "node:test";
import assert from "node:assert/strict";
import {visibleThread,visibleReplies,groupSeries,rankedReplies} from "../app/lib/readerReplies.mjs";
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
test("Görünmeyen ve yinelenen devamlar puan hesabına girmez",()=>{
 const root={id:"a",score:100,status:"withdrawn",user_id:"secret"};
 const child={id:"b",root_reply_id:"a",score:7,status:"active"};
 const rows=[root,child,child,{...child,id:"c",status:"suspended",score:80},
  {...child,id:"d",root_reply_id:"absent",score:900}];
 const ranked=rankedReplies([{contribution_id:"m",discussion_replies:rows}],"m");
 assert.equal(ranked.length,2);
 assert.equal(JSON.stringify(ranked).includes("secret"),false);
 assert.equal(groupSeries(rows)[0].overall,7);
 assert.equal(groupSeries(ranked)[0].series.length,1);
 assert.deepEqual(groupSeries([{...root,status:"suspended"},child]),[]);
 assert.deepEqual(groupSeries([root]),[]);
});

test("Silinen ilk yanıtın sahibi tartışmayı başlatan alanından da görünmez",()=>{
 const thread={started_by:"secret",discussion_replies:[
  {id:"a",status:"withdrawn",user_id:"secret",content:"secret"},
  {id:"b",root_reply_id:"a",status:"active",user_id:"reader",content:"devam"}
 ]};
 const result=visibleThread(thread,null);
 assert.equal(JSON.stringify(result).includes("secret"),false);
 assert.equal(result.discussion_replies[1].content,"devam");
 assert.equal(visibleThread({...thread,started_by:"reader"},null).started_by,"reader");
});
