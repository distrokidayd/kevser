import test from "node:test";
import assert from "node:assert/strict";
import {studioPlanId,studioShelf,readPlan} from "../app/lib/studioPlan.mjs";
const catalog=[{id:"246",language:"en"},{id:"777",language:"en"}];
const ed={id:"246-en",source_kind:"catalog",work_id:"246",source_ref:"246",language:"en",price_kurus:0};
test("Public local EPUB editions keep distinct sources and plans including the legacy ID",()=>{
 const rows=studioShelf(catalog,[{...ed,id:"246-en-b",source_ref:"777"},ed]);
 assert.deepEqual(rows.map(studioPlanId),["246","246-en-b"]);
 assert.equal(rows[1].sourceId,"777");
 for(const id of ["246","246-en-b"]){
   const plan={id,start:100,extended:false};
   assert.deepEqual(readPlan({getItem:()=>JSON.stringify(plan)},"plan",rows),plan);
 }
});
test("No external, paid, private, unknown or mismatched EPUB enters the studio shelf",()=>{
 for(const change of [{source_kind:"private"},{source_kind:"external"},{price_kurus:10},{source_ref:"123"},{work_id:"123"},{id:"246-en-../"},{language:"fa",id:"246-fa"}])
   assert.deepEqual(studioShelf(catalog,[{...ed,...change}]),[]);
});
test("Another language keeps the original plan separate",()=>{
 const rows=studioShelf([...catalog,{id:"888",language:"tr"}],[ed,{...ed,id:"246-tr",language:"tr",source_ref:"888"}]);
 assert.deepEqual(rows.map(studioPlanId),["246","246-tr"]);
});

import {studioCoverPaths} from "../app/lib/studioPlan.mjs";
test("Yönetim önizlemesinde yalnız aynı baskının yerel EPUB kapağı kullanılır",()=>{
 const sources=catalog.map(row=>({...row,cover:row.id+"-kapak.png"}));
 const second={...ed,id:"246-en-b",source_ref:"777"};
 const paths=studioCoverPaths(sources,[ed,second]);
 assert.equal(paths.get("246-en"),"/eserler/246-kapak.png");
 assert.equal(paths.get("246-en-b"),"/eserler/777-kapak.png");
 for(const patch of [{source_kind:"private"},{source_kind:"external"},{price_kurus:100},{language:"fa"},{source_ref:"unknown"}])
   assert.equal(studioCoverPaths(sources,[{...second,...patch}]).size,0);
 assert.equal(studioCoverPaths([{...sources[0],cover:"../246-kapak.png"}],[ed]).size,0);
});
