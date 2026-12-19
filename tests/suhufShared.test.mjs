import assert from "node:assert/strict";
import test from "node:test";
import {sharedTarget,visitorItems} from "../app/lib/suhufPosts.mjs";
const post={section:"posts",key:"i-1",network:"youtube",published:true};
const source={...post,section:"youtube"};
const page={visible:true,tabs:["posts","youtube"],items:[post,source]};
test("Shared links select the exact tab even when two copies share a key",()=>{
 assert.equal(sharedTarget(page,"#posts-i-1"),post);
 assert.equal(sharedTarget(page,"#youtube-i-1"),source);
 assert.equal(sharedTarget(page,"#posts-i-2"),null);
});
test("Hidden source, private page, individual hiding and pending approval block shared imports",()=>{
 for(const patch of [{visible:false},{tabs:["posts"]},{hidden:["i-1"]},{items:page.items.map(i=>({...i,published:false}))}]){
   const p={...page,...patch};
   for(const tab of page.tabs){
     assert.equal(sharedTarget(p,"#"+tab+"-i-1"),null);
     assert.deepEqual(visitorItems(p,tab),[]);
   }
 }
});
test("Public contribution links do not need the independent post flag",()=>{
 const row={section:"comments",key:"c-1"};
 assert.equal(sharedTarget({visible:true,tabs:["comments"],items:[row]},"#comments-c-1"),row);
});
