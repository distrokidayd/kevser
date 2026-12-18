import test from "node:test";
import assert from "node:assert/strict";
import {readerPage} from "../app/lib/readerPage.mjs";

const id=n=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
function fixture(){
 const entries=Array.from({length:16},(_,i)=>({
   id:id(i),user_id:i===1?"other":"person",status:i===3?"suspended":"active",
   type:i===4?"translation":"commentary",content:"text-"+i,books:{slug:i%2?"devlet":"rubailer"},
   edition:i===5?2:null,private:"secret"
 }));
 function query(rows){
   return {
     select(){return this},order(){return this},
     eq(k,v){rows=rows.filter(r=>r[k]===v);return this},
     neq(k,v){rows=rows.filter(r=>r[k]!==v);return this},
     in(k,values){return {data:rows.filter(r=>values.includes(r[k]))}},
     maybeSingle(){return {data:rows[0]}},
     range(a,b){return {data:rows.slice(a,b+1)}}
   };
 }
 return {
   from(table){if(table==="written_sections")return query([{contribution_id:id(5),origin:"246-en"}]);return query(table==="profiles"?[{id:"person",email:"private@example.com",username:"private"}]:entries)},
   rpc(name,{p_slug}){
     assert.equal(name,"book_comment_sections");
     return query(entries.filter(r=>r.books.slug===p_slug&&r.id!==id(2)));
   }
 };
}
test("Member page only exposes public contributions across works and editions",async()=>{
 const first=await readerPage(fixture(),id(0),1);
 assert.equal(first.name,"Kevser okuru");
 assert.equal(first.more,true);
 assert.equal(first.rows.length,10);
 assert.equal(first.rows[1].edition,2);
 assert.equal(first.rows[1].slug,"devlet");
 const second=await readerPage(fixture(),id(0),2);
 assert.equal(second.more,false);
 const rows=first.rows.concat(second.rows);
 assert.deepEqual(rows.map(r=>r.id),[0,5,6,7,8,9,10,11,12,13,14,15].map(id));
 assert.doesNotMatch(JSON.stringify(rows),/secret|person|private/);
});
test("Hidden, unselected or invalid anchors cannot reveal an author's other work",async()=>{
 for(const anchor of [id(2),id(3),id(4),id(90),"person",null])
   assert.equal(await readerPage(fixture(),anchor,1),null);
 for(const page of [0,-1,1.5,3])assert.equal(await readerPage(fixture(),id(0),page),null);
});
test("Only the displayed contribution receives its source edition",async()=>{
 const {rows}=await readerPage(fixture(),id(0),1,true);
 assert.equal(rows[1].origin,"246-en");
 assert.equal(rows[0].origin,undefined);
});
