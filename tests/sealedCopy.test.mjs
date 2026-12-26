import test from "node:test";
import assert from "node:assert/strict";
import {sealedCopy} from "../app/lib/sealedCopy.mjs";
const row={id:1,verified:true,book_id:"b",seal_code:"example-1234"};
const seal={book_id:"b",code:row.seal_code,language_code:" EN "};
const edition={book_id:"b",work_id:"1497",id:"en1",language:"en"};
const copies=[edition,{...edition,id:"en2"},{...edition,id:"grc",language:"grc"}];
const read=(change,versions=copies)=>sealedCopy(row,{},"1497",{...seal,...change},versions);
test("Only one matching edition may open and the original code stays private",()=>{
  const copy=read({product_number:"en2"});
  assert.equal(copy.editionId,"en2");
  assert.equal(copy.sealHint,"••••1234");
  assert.equal(JSON.stringify(copy).includes(row.seal_code),false);
  assert.equal(read({},[edition]).editionId,"en1");
  assert.equal(read({}).editionId,undefined);
  assert.equal(read({product_number:"grc"}).editionId,undefined);
  assert.equal(read({},[{...edition,work_id:"246"}]).editionId,undefined);
});
test("Mismatched or missing seals give no hint or edition, short codes stay hidden",()=>{
  for(const change of [{code:"wrong"},{book_id:"other"}]){
    const copy=read(change,[edition]);
    assert.equal(copy.verified,false);
    assert.equal(copy.sealHint,null);
    assert.equal(copy.editionId,undefined);
  }
  assert.equal(sealedCopy({...row,seal_code:"ABC"},{},"1497",{...seal,code:"ABC"},[edition]).sealHint,"••••");
  assert.equal(sealedCopy(row,{},"1497",null,[edition]).verified,false);
});

import {libraryHeaders} from "../app/lib/sealedCopy.mjs";
import {profileReadMatches} from "../app/lib/previewKey.mjs";
test("Kitaplık ve mühür yalnız aynı üyeyle açılan aynı oturumda eşleşir",()=>{
 const headers=new Headers(libraryHeaders("member1","session1"));
 const matches=(userId,sessionId)=>profileReadMatches({userId,sessionId},headers);
 assert.equal(matches("member1","session1"),true);
 assert.equal(matches("member2","session1"),false);
 assert.equal(matches("member1","session2"),false);
 assert.throws(()=>libraryHeaders("member1",null));
 assert.throws(()=>libraryHeaders(null,"session1"));
});

import {watchSealedCopies} from "../app/lib/sealedCopy.mjs";
test("Mühürlü raf eski oturumdan geç gelen arama kayıtlarını kullanmaz",async()=>{
 const win=Object.assign(new EventTarget(),{document:new EventTarget()});
 const seen=[],pending=[];
 const start=session=>watchSealedCopies(win,"member",session,(...args)=>seen.push(args),
   (url,opts)=>new Promise(resolve=>pending.push({url,opts,resolve})));
 const finish=async(index,title)=>{
   pending[index].resolve({ok:true,json:async()=>({success:true,books:[{title}]})});
   await new Promise(resolve=>setImmediate(resolve));
 };
 const first=start("first");
 first();
 const second=start("next");
 await finish(1,"Devlet");
 await finish(0,"Önceki");
 assert.deepEqual(seen.at(-1),[[{title:"Devlet"}],false,false]);
 win.document.hidden=true;
 win.document.dispatchEvent(new Event("visibilitychange"));
 assert.deepEqual(seen.at(-1),[[],true,false]);
 win.document.hidden=false;
 win.document.dispatchEvent(new Event("visibilitychange"));
 pending[2].resolve({ok:false,status:409});
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(seen.at(-1),[[],false,true]);
 assert.equal(pending[2].opts.headers["x-kevser-session"],"next");
 assert.ok(pending.every(({url,opts})=>url==="/api/get-my-books"&&!opts.body&&!opts.method));
 second();
});
