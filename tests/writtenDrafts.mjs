import assert from "node:assert/strict";
import {draftAccess,canSendReview,saveWritten,writtenList,readWritten} from "../app/lib/writtenDrafts.mjs";
const store=new Map();
const storage={get length(){return store.size},key:i=>[...store.keys()][i],getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
const draft={kind:"Diğer",otherKind:"Deneme",body:"ü".repeat(18000),title:"Gül",summary:"Vakit",language:"Türkçe",scope:"one",section:"",ranges:[["6","16"],["54","65"]],links:["246-en","1497-en","246-fa"]};
const id=saveWritten(storage,"a","246-fa",draft,["246-en"]);
assert.throws(()=>saveWritten(storage,null,"246-fa",draft,[]));
assert.equal(writtenList(storage,"b","246-fa").length,0);
assert.equal(readWritten(storage,"b","246-fa",id,[]),null);
assert.equal(readWritten(storage,"a","246-en",id,[]),null);
const result=readWritten(storage,"a","246-fa",id,["246-en"]);
assert.deepEqual(result.links,["246-en"]);
assert.equal(result.language,draft.language);
assert.equal(result.body,draft.body);
assert.deepEqual(result.ranges,draft.ranges);
assert.deepEqual(readWritten(storage,"a","246-fa",id,[]).links,[]);
saveWritten(storage,"a","246-fa",{...draft,scope:"other",section:"Chapter IV",ranges:[]},[]);
assert.equal(writtenList(storage,"a","246-fa").length,2);
assert.throws(()=>saveWritten(storage,"a","246-fa",{...draft,title:"x".repeat(61)},[]));

assert.equal(draftAccess(false,"a","review"),"wait");
for(const action of ["list","read","save","import","export","unknown"])
  assert.equal(draftAccess(true,null,action),"guest");
assert.equal(draftAccess(true,null,"review"),"preview");
assert.equal(draftAccess(true,"a","save"),"member");
const checked={member:"a",edition:"246-fa"};
assert.equal(canSendReview(checked,"a","246-fa",false),true);
for(const [member,edition,trial] of [[null,"246-fa",false],["a","246-en",false],["b","246-fa",false],["a","246-fa",true]]){
  assert.equal(canSendReview(checked,member,edition,trial),false);
}
assert.equal(canSendReview({...checked,member:null},"a","246-fa",false),false);

import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
// Exercise the actual embedded recorder with fake permission prompts and tracks.
const html=readFileSync(new URL("../public/kevser/katki.html",import.meta.url),"utf8");
const events={},pending=[],controls={},parent={};
const ctx={parent,location:{origin:"https://example.test"},tab:2,rec:null,busy6:false,stream6:null,
  window:{MediaRecorder:true,addEventListener:(k,cb)=>events[k]=cb},
  navigator:{mediaDevices:{getUserMedia:()=>new Promise(resolve=>pending.push(resolve))}},
  el:id=>controls[id]??={dataset:{}},record:{classList:{remove(){}}},status6:{},
  aud:{pause(){}},vid:{pause(){}},ico:()=>"",showClip(){},document:{querySelectorAll:()=>[]},
  release6(){ctx.stream6?.getTracks().forEach(t=>t.stop());ctx.stream6=null}};
runInNewContext(html.slice(html.indexOf("let captureAttempt="),html.indexOf("function typeName()")),ctx);
const stopped=[],stream=n=>({getTracks:()=>[{stop:()=>stopped.push(n)}]});
const first=ctx.record.onclick();
events.pagehide();
assert.equal(ctx.busy6,false);
const second=ctx.record.onclick();
pending[1](stream(2));await second;
pending[0](stream(1));await first;
assert.deepEqual(stopped,[1]);
const hide={source:parent,origin:ctx.location.origin,data:{type:"desk-hidden"}};
events.message({...hide,source:{}});
events.message({...hide,origin:"https://other.test"});
assert.equal(ctx.busy6,true);
events.message(hide);
assert.equal(ctx.busy6,false);
assert.deepEqual(stopped,[1,2]);
ctx.busy6=true;ctx.stream6=stream(3);
ctx.rec={state:"recording",stop(){stopped.push("stop");this.state="inactive"}};
events.pagehide();events.pagehide();
assert.deepEqual(stopped,[1,2,"stop",3]);
