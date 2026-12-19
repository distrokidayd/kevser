import test from "node:test";
import assert from "node:assert/strict";
import {replyKey,saveReply,readReply,forgetReply} from "../app/lib/replyBackup.mjs";
const store=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
const draft={text:"🌹\n".repeat(6000),title:"Türkçe",summary:"Bir açıklama",language:"tr"};
test("Reply backups never cross accounts, contributions or branches",()=>{
 const s=store(),key=replyKey("a","b","c");
 const raw=saveReply(s,key,{...draft,secret:"ignored"});
 assert.deepEqual(readReply(s,key,{tr:true}),draft);
 assert.ok(!raw.includes("secret"));
 for(const other of [replyKey("b","b","c"),replyKey("a","c","c"),replyKey("a","b"),replyKey(null,"b")]){
   assert.equal(readReply(s,other,{tr:true}),null);
 }
 s.setItem("other",raw);
 assert.throws(()=>readReply(s,"other",{tr:true}));
 assert.throws(()=>readReply(s,key,{en:true}));
});
test("Old submission cannot erase a newer draft",()=>{
 const s=store(),key=replyKey("a","b");
 const first=saveReply(s,key,draft);
 const second=saveReply(s,key,{...draft,text:"new"});
 assert.equal(forgetReply(s,key,first),false);
 assert.equal(forgetReply(s,key,second),true);
 assert.equal(readReply(s,key,{tr:true}),null);
 assert.throws(()=>saveReply({setItem(){throw Error("quota")}},key,draft),/quota/);
});
