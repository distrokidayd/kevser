import test from "node:test";
import assert from "node:assert/strict";
import {socialPage,trialKey,trialRows} from "../app/lib/socialInbox.mjs";
test("Trial follow list is per member and never creates incoming requests",()=>{
 const map=new Map([[trialKey("a","member","b"),JSON.stringify({name:"B",following:true,relation:"sent"})],
 [trialKey("x","member","z"),JSON.stringify({name:"Z",following:true})],
 [trialKey("a","author","Hayyam"),JSON.stringify({following:true})]]);
 const storage={length:map.size,key:i=>[...map.keys()][i],getItem:k=>map.get(k)};
 assert.deepEqual(trialRows(storage,"a","following").map(x=>x.name),["B","Hayyam"]);
 assert.deepEqual(trialRows(storage,"a","sent").map(x=>x.name),["B"]);
 assert.deepEqual(trialRows(storage,"a","received"),[]);
});
test("Only own pending requests are shown and private fields stay server-side",async()=>{
 const tables={reader_connections:[
 {sender:"a",recipient:"b",accepted:false},{sender:"c",recipient:"a",accepted:false},
 {sender:"a",recipient:"d",accepted:true},{sender:"z",recipient:"a",accepted:true},{sender:"z",recipient:"c",accepted:false}],
 reader_follows:[{member_id:"z",target_kind:"author",target_id:"X"},{member_id:"a",target_kind:"author",target_id:"Hayyam"}],
 profiles:[{id:"c",username:"private",email:"private@example.org"},{id:"b",username:"B",email:"other@example.org"}]};
 const db={from(table){let data=tables[table];return {
   select(){return this},order(){return this},eq(k,v){data=data.filter(x=>x[k]===v);return this},
   or(filter){assert.equal(filter,"sender.eq.a,recipient.eq.a");return this},
   in(k,v){return {data:data.filter(x=>v.includes(x[k]))}},range(a,b){return {data:data.slice(a,b+1)}}
 }}};
 assert.deepEqual((await socialPage(db,"a","received",0)).rows,[{kind:"member",target:"c",name:"Kevser okuru"}]);
 assert.deepEqual((await socialPage(db,"a","sent",0)).rows,[{kind:"member",target:"b",name:"B"}]);
 assert.deepEqual((await socialPage(db,"a","following",0)).rows,[{kind:"author",target:"Hayyam",name:"Hayyam"}]);
 await assert.rejects(socialPage(db,"","sent",0));
 await assert.rejects(socialPage(db,"a","other",0));
 assert.deepEqual((await socialPage(db,"a","friends",0)).rows.map(r=>r.target),["d","z"]);
 await assert.rejects(socialPage(db,"a,recipient.eq.b","friends",0));
});

import {socialProfileLinks} from "../app/lib/readerSuhuf.mjs";
test("Sosyal listede yalnız açık üyeye Suhuf bağlantısı verilir",async()=>{
 const rows=[{kind:"member",target:"a"},{kind:"member",target:"b",handle:"old"},{kind:"author",target:"a"}];
 const db={from(){return this},select(){return this},eq(){return this},in(key,ids){
   assert.deepEqual(ids,["a","b"]);
   return {data:[{member:"a",visible:true,handle:"acik"},{member:"b",visible:false,handle:"gizli"}]};
 }};
 const values=await socialProfileLinks(db,rows);
 assert.deepEqual(values.map(r=>r.handle),["acik",undefined,undefined]);
 assert.equal((await socialProfileLinks({},values)).some(r=>"handle" in r),false);
});
