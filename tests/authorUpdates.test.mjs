import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {authorUpdates} from "../app/lib/authorUpdates.mjs";
const works=JSON.parse(readFileSync(new URL("../app/lib/klasikler.json",import.meta.url)));
const work=works.find(w=>w.id==="246"),paths={"246":["omerhayyam","rubailer"]};
const author={kind:"author",target:work.author,since:"2026-01-01"};
const member={...author,kind:"member"};
const book={slug:"omerhayyam-rubailer",author:work.author,created_at:"2026-01-02"};
const copies=[{work_id:"246",language:"en"},{work_id:"246",language:"fa",is_original:true}];
function query(entry=book,versions=copies){
 const db={from(table){return {select(){return this},in(){return {data:table==="books"?[entry]:versions}}}}};
 return authorUpdates(db,[author,member],works,paths,Date.parse("2026-01-03"));
}
test("Followed catalogue author links to original edition, not a namesake member",async()=>{
 const [row,peer]=await query();
 assert.deepEqual(row.updates,[{id:"246",title:work.title,language:"fa",date:Date.parse(book.created_at)}]);
 assert.equal(peer.updates,undefined);
 assert.equal((await query(book,copies.slice(0,1)))[0].updates[0].language,"en");
});
test("No notice for earlier, future, mismatched or unavailable works",async()=>{
 for(const changes of [{created_at:author.since},{created_at:"2026-02-01"},{author:"Other"},{slug:"other"}])
   assert.deepEqual((await query({...book,...changes}))[0].updates,[]);
 assert.deepEqual((await query(book,[]))[0].updates,[]);
 assert.deepEqual(await authorUpdates(null,[member],works,paths),[member]);
});
