import test from "node:test";
import assert from "node:assert/strict";
import {appealWindow,visibleContributions,authorAppeal} from "../app/lib/appealWindow.mjs";

const start=Date.parse("2026-12-15T12:00:00Z");
const vote=(userId,decision="approve",offset=0)=>({userId,decision,votedAt:new Date(start+offset).toISOString()});
const report={id:"a",publisher_votes:[vote("one","approve",-60000),vote("two")]};
test("Baskıya giren askıdaki katkı yalnız sahibine görünür, itiraz durumu oyları açıklamaz",()=>{
 const suspended={id:"c",edition:2,status:"suspended",user_id:"owner"};
 const active={id:"v",status:"active"};
 for(const member of [null,"other"])assert.deepEqual(visibleContributions([active,suspended],member),[active]);
 assert.deepEqual(visibleContributions([active,suspended],"owner"),[active,suspended]);
 const entry={...report,contribution_id:"c",appeals:[]};
 assert.deepEqual(authorAppeal([entry],"owner",start),{state:"open",end:start+86400000});
 assert.equal(authorAppeal([entry],"owner",start+86400000).state,"expired");
 entry.appeals.push({user_id:"owner",contribution_id:"c"});
 assert.equal(authorAppeal([entry],"owner",start+86400000).state,"sent");
 entry.admin_decision="keep_suspended_from_appeal";
 assert.equal(authorAppeal([entry],"owner",start).state,"closed");
});
test("İkinci onaydan itibaren tam 24 saat",()=>{
  assert.equal(appealWindow([report],start+86400000-1).expired,false);
  assert.equal(appealWindow([report],start+86400000).expired,true);
});
test("Tekrarlı yayıncı, iki ret ve geçersiz zaman itiraz başlatmaz",()=>{
  for(const publisher_votes of [[vote("a"),vote("a")],[vote("a","reject"),vote("b","reject"),vote("c"),vote("d")],[vote("a"),{...vote("b"),votedAt:null}]]){
    assert.equal(appealWindow([{publisher_votes}],start),null);
  }
});
test("En son karar kullanılır, yönetici kararından sonra eski şikâyete dönülmez",()=>{
  const latest={id:"b",publisher_votes:[vote("a"),vote("b","approve",5000)]};
  assert.equal(appealWindow([latest,report],start+6000).reportId,"b");
  assert.equal(appealWindow([report,{...latest,admin_decision:"closed"}],start+6000),null);
});

import {validReviewTarget} from "../app/lib/appealWindow.mjs";
test("Şikâyet ve itiraz tam bir hedef gerektirir",()=>{
 const id="00000000-0000-4000-a000-000000000001";
 assert.ok(validReviewTarget(id,null));
 assert.ok(validReviewTarget(undefined,id));
 for(const args of [[null,null],[id,id],[id,""],[[],id],[false,id],["invalid",null]])
   assert.equal(validReviewTarget(...args),false);
});

import {attachReplyAppeals} from "../app/lib/appealWindow.mjs";
test("Yanıt itirazı yalnız ilgili askıdaki yanıtın sahibine ve doğru karara bağlanır",async()=>{
 const replies=["a","b","c","d"].map(id=>({id,status:"suspended",user_id:"owner"}));
 replies[2].status="active";replies[3].user_id="other";
 const threads=[{discussion_replies:replies}];
 const appeal={reply_id:"a",user_id:"owner"};
 const rows=["a","b"].map(id=>({...report,id,reply_id:id,appeals:[appeal]}));
 let queries=0;
 const db={from(){return this},select(){return this},is(){return this},in(key,ids){
   queries++;assert.equal(key,"reply_id");assert.deepEqual(ids,["a","b"]);return {data:rows};
 }};
 await attachReplyAppeals(db,threads,null,start);
 assert.equal(queries,0);
 await attachReplyAppeals(db,threads,"owner",start);
 assert.deepEqual(replies.map(r=>r.appeal?.state),["sent","open",undefined,undefined]);
 await attachReplyAppeals(db,threads,"owner",start+86400000);
 assert.deepEqual(replies[1].appeal,{state:"expired",end:start+86400000});
 db.in=()=>({error:true});
 await attachReplyAppeals(db,threads,"owner",start);
 assert.deepEqual(replies[1].appeal,{state:"unavailable"});
});

import {cardReportTarget} from "../app/lib/appealWindow.mjs";
test("Büyütülmüş kartta şikâyet seçili katkıya veya ilgili dizi yanıtına yönelir",()=>{
 const row={id:"00000000-0000-4000-a000-000000000001",user_id:"a"};
 const reply={id:"00000000-0000-4000-a000-000000000002",user_id:"b",root_reply_id:"root"};
 assert.deepEqual(cardReportTarget(row,null,"b"),{contribution_id:row.id});
 assert.deepEqual(cardReportTarget(row,reply,"a"),{reply_id:reply.id});
 assert.equal(cardReportTarget(row,reply,"b"),null);
 assert.equal(cardReportTarget(row,null,null),null);
 assert.equal(cardReportTarget(row,null,"a"),null);
 for(const state of [{withdrawn:true},{status:"suspended"},{id:"demo"}])
   assert.equal(cardReportTarget(row,{...reply,...state},"a"),null);
});

import {sameComplaint} from "../app/lib/appealWindow.mjs";
test("Yinelenen isteğin üyesi, gerekçesi ve hedefi aynı olmalı",()=>{
 const data={reported_by:"u",contribution_id:null,reply_id:"r",reason:"metin"};
 assert.ok(sameComplaint({...data},data));
 for(const change of [{reported_by:"x"},{reply_id:"s"},{reason:"yeni"},{contribution_id:"c",reply_id:null}])
   assert.equal(sameComplaint(data,{...data,...change}),false);
});
test("Ayrı şikâyetlerin tekil oyları birleşmez ve geç gelen tek oy süreyi uzatmaz",()=>{
 const a={id:"a",publisher_votes:[vote("one")]},b={id:"b",publisher_votes:[vote("two","approve",500)]};
 assert.equal(appealWindow([a,b],start+500),null);
 a.publisher_votes.push(vote("three","approve",100));
 assert.equal(appealWindow([b,a],start+500).end,start+100+86400000);
});
