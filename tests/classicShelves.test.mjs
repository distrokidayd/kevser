import test from "node:test";
import assert from "node:assert/strict";
import {classicShelves} from "../app/lib/classicTrial.mjs";
const books=[{id:"1497"}];
function row(id,price,status="pending",trial=false){
 return {edition_id:id,status,trial,classic_editions:{work_id:"1497",language:"en",price_kurus:price}};
}
test("Account and demo amounts stay separate, owned and newly free books do not raise totals",()=>{
 const [account,demo]=classicShelves([row("a",1500),row("b",0),row("c",1300,"owned"),row("d",400,"pending",true)],books);
 assert.deepEqual([account.total,demo.total],[1500,400]);
 assert.equal(account.groups.free[0].edition_id,"b");
 assert.equal(account.groups.owned[0].edition_id,"c");
 assert.equal(demo.trial,true);
});
test("Incomplete and mismatched records stay visible without an access link or payable price",()=>{
 const missing=row("a",100),wrong=row("b",100);
 missing.classic_editions.work_id="missing";
 wrong.classic_editions.id="other";
 const [account]=classicShelves([missing,wrong,row("c",null),row("d",200,"other")],books);
 assert.equal(account.groups.unknown.length,4);
 assert.equal(account.total,0);
 assert.deepEqual(classicShelves([],books),[]);
});
