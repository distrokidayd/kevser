import test from "node:test";
import assert from "node:assert/strict";
import {watchSeal} from "../app/lib/watchSeal.mjs";

const record={ok:true,member:"reader",book_slug:"platon-devlet",hasBook:true};
const reply=data=>({ok:true,json:async()=>data});
const start=(request,states,events=new EventTarget())=>watchSeal({request,events,
  member:record.member,slug:record.book_slug,report:s=>states.push(s)});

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
