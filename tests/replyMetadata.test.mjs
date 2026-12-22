import test from "node:test";
import assert from "node:assert/strict";
import {replyMetadata,editReplyMetadata} from "../app/lib/replyBackup.mjs";
test("Switching between written, video and voice replies preserves separate metadata",()=>{
 const written={title:"Rubai",summary:"Bir dize",language:"tr"};
 let state=editReplyMetadata({},"text",written);
 for(const mode of ["video","audio"]){
   assert.equal(replyMetadata(state,mode).language,"");
   state=editReplyMetadata(state,mode,old=>({...old,title:mode,language:"en"}));
 }
 state=editReplyMetadata(state,"video",null);
 assert.deepEqual(replyMetadata(state,"text"),written);
 assert.equal(replyMetadata(state,"audio").title,"audio");
 assert.deepEqual(replyMetadata(state,"video"),{title:"",summary:"",language:""});
});
test("Restoring a text backup does not overwrite a pending recording",()=>{
 const other=editReplyMetadata({},"audio",{title:"Ses",language:"fa",summary:""});
 const next=editReplyMetadata(other,"text",{title:"Yazı",language:"tr",summary:""});
 assert.equal(next.audio.language,"fa");
 assert.equal(next.text.language,"tr");
 assert.equal(other.text,undefined);
});
