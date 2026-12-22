import test from "node:test";
import assert from "node:assert/strict";
import {attachReplyPeople} from "../app/lib/replyPeople.mjs";
test("Only active replies and public Suhuf pages receive links for members",async()=>{
 const replies=["a","b","c","a"].map(user_id=>({user_id,status:"active"}));
 replies.push({user_id:"a",status:"suspended"},{withdrawn:true});
 const threads=[{discussion_replies:replies}];
 let calls=0;
 const db={from(){calls++;return this},select(){return this},eq(){return this},in(key,ids){
   assert.deepEqual(ids,["a","b","c"]);
   return {data:[{member:"a",handle:"ada",display_name:"Ada",visible:true},{member:"b",handle:"bbb",visible:false},{member:"c",handle:"../",visible:true}]};
 }};
 await attachReplyPeople(db,threads,null);
 assert.equal(calls,0);
 await attachReplyPeople(db,threads,"reader");
 assert.equal(calls,1);
 assert.deepEqual(replies.map(r=>!!r.profile),[true,false,false,true,false,false]);
 assert.deepEqual(replies[0].profile,{handle:"ada",name:"Ada"});
});
test("Unavailable profile lookup leaves replies intact",async()=>{
 const rows=[{discussion_replies:[{user_id:"a",status:"active",content:"Gül"}]}];
 const original=structuredClone(rows);
 await attachReplyPeople({},rows,"reader");
 assert.deepEqual(rows,original);
});
