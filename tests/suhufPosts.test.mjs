import test from "node:test";
import assert from "node:assert/strict";
import {postInput,postOrder,visitorItems} from "../app/lib/suhufPosts.mjs";
const post={key:"p-00000000-0000-0000-0000-000000000001",section:"posts",kind:"note",title:"",body:"Deneme",source:"",revision:0,pinned:false,published:true};
test("Only the author-facing post fields are writable",()=>{
 assert.equal(postInput({...post,member:"someone"}).member,undefined);
 assert.equal(postInput({...post,kind:"article"}),null);
 assert.equal(postInput({...post,kind:"quote"}),null);
 assert.equal(postInput({...post,kind:"quote",source:"Rubailer"}).revision,1);
});
test("Private pages, hidden tabs, drafts and individual hidden posts cannot appear in visitor mode",()=>{
 const page={visible:true,tabs:["posts"],hidden:[],items:[post,{...post,key:"draft",published:false,pinned:true}]};
 assert.deepEqual(visitorItems(page,"posts"),[post]);
 for(const change of [{visible:false},{tabs:[]},{hidden:[post.key]}])assert.deepEqual(visitorItems({...page,...change},"posts"),[]);
 assert.equal(postOrder(page.items)[0].key,"draft");
});
