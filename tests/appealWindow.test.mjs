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
