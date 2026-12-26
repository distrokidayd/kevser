import test from "node:test";
import assert from "node:assert/strict";
import {watchSeal} from "../app/lib/watchSeal.mjs";

const record={ok:true,member:"reader",book_slug:"platon-devlet",hasBook:true};
const reply=data=>({ok:true,json:async()=>data});
const start=(request,states,events=new EventTarget())=>watchSeal({request,events,
  member:record.member,sessionId:"demo-session",slug:record.book_slug,report:s=>states.push(s)});

test("Sekmeye dönüşte sadece eserin mührü sorgulanır, taslak gönderilmez",async()=>{
  const events=new EventTarget(),calls=[],states=[];
  const sub=start(async(url,options)=>{
    calls.push([url,JSON.parse(options.body)]);
    return reply(record);
  },states,events);
  events.dispatchEvent(new Event("focus"));
  await new Promise(resolve=>setImmediate(resolve));
  sub.stop();
  events.dispatchEvent(new Event("focus"));
  assert.deepEqual(calls,[["/api/check-user-book",{book_slug:record.book_slug}]]);
  assert.deepEqual(states,["checking","verified"]);
});

test("Başka okurun veya kitabın mührü, oturum kaybı ve eksik mühür onay sayılmaz",async()=>{
  for(const changes of [{member:"other"},{book_slug:"omerhayyam-rubailer"},{ok:false},{hasBook:false}]){
    const states=[];
    const sub=start(async()=>reply({...record,...changes}),states);
    await sub.check();
    assert.deepEqual(states,["checking",changes.hasBook===false?"missing":"error"]);
    sub.stop();
  }
});

test("Geç gelen sonuç son kontrolü veya kapatılan düzenleyiciyi değiştirmez",async()=>{
  const pending=[],states=[];
  const sub=start(()=>new Promise(resolve=>pending.push(resolve)),states);
  const a=sub.check(),b=sub.check();
  pending[1](reply({...record,hasBook:false}));
  await b;
  pending[0](reply(record));
  await a;
  const c=sub.check();
  sub.stop();
  pending[2](reply(record));
  await c;
  assert.deepEqual(states,["checking","checking","missing","checking"]);
});

import {matchesReader} from "../app/lib/readerReplies.mjs";
test("Mühür kontrolü aynı okurun başka oturumunda ve farklı üyede kabul edilmez",async()=>{
 const states=[];
 let headers;
 const sub=start(async(url,opts)=>{headers=new Headers(opts.headers);return reply(record)},states);
 await sub.check();
 sub.stop();
 await sub.check();
 assert.deepEqual(states,["checking","verified"]);
 assert.equal(matchesReader(headers,{userId:"reader",sessionId:"demo-session"}),true);
 assert.equal(matchesReader(headers,{userId:"reader",sessionId:"next"}),false);
 assert.equal(matchesReader(headers,{userId:"other",sessionId:"demo-session"}),false);
});
test("Oturumsuz mühür dönüşünde otomatik istek başlatılmaz",async()=>{
 const events=new EventTarget(),states=[];
 let calls=0;
 const sub=watchSeal({events,member:"reader",slug:record.book_slug,request:()=>calls++,report:s=>states.push(s)});
 events.dispatchEvent(new Event("focus"));
 await sub.check();
 sub.stop();
 assert.equal(calls,0);
 assert.deepEqual(states,["error"]);
});

import {writtenSealRequired} from "../app/lib/watchSeal.mjs";
test("Yazı önizlemesinde yalnız açık mühür hatası mühür eklemeye yönlendirir",()=>{
 const missing={ok:false,code:"SEAL_REQUIRED"};
 assert.equal(writtenSealRequired(403,missing),true);
 for(const status of [200,401,409,429,503])assert.equal(writtenSealRequired(status,missing),false);
 for(const result of [null,{ok:false},{...missing,ok:true},{ok:false,code:"FORBIDDEN"}])
   assert.equal(writtenSealRequired(403,result),false);
});

test("Mobil sekme ve geçmiş dönüşleri açık mühür kontrolünü yeniler, birlikte gelen odak olayı ikinci istek açmaz",async()=>{
 const doc=Object.assign(new EventTarget(),{hidden:true});
 const events=Object.assign(new EventTarget(),{document:doc});
 const pending=[],states=[];
 const sub=start((url,{signal})=>new Promise(resolve=>pending.push({signal,resolve})),states,events);
 const focus=()=>events.dispatchEvent(new Event("focus"));
 const restore=()=>events.dispatchEvent(Object.assign(new Event("pageshow"),{persisted:true}));
 const visibility=hidden=>{doc.hidden=hidden;doc.dispatchEvent(new Event("visibilitychange"))};
 focus();restore();
 assert.equal(pending.length,0);
 visibility(false);focus();restore();
 assert.equal(pending.length,1);
 visibility(true);
 assert.ok(pending[0].signal.aborted);
 visibility(false);
 pending[0].resolve(reply(record));
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(states,["checking","checking"]);
 events.dispatchEvent(new Event("pagehide"));
 assert.ok(pending[1].signal.aborted);
 restore();focus();
 pending[1].resolve(reply(record));
 pending[2].resolve(reply({...record,hasBook:false}));
 await new Promise(resolve=>setImmediate(resolve));
 sub.stop();visibility(true);visibility(false);restore();focus();
 assert.equal(pending.length,3);
 assert.deepEqual(states,["checking","checking","checking","missing"]);
});
