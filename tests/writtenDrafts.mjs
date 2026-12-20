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
