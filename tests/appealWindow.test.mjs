import test from "node:test";
import assert from "node:assert/strict";
import {appealWindow} from "../app/lib/appealWindow.mjs";

const start=Date.parse("2026-12-15T12:00:00Z");
const vote=(userId,decision="approve",offset=0)=>({userId,decision,votedAt:new Date(start+offset).toISOString()});
const report={id:"a",publisher_votes:[vote("one","approve",-60000),vote("two")]};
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
