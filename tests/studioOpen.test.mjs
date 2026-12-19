import test from "node:test";
import assert from "node:assert/strict";
import {prepareStudioBook} from "../app/lib/studioOpen.mjs";

function options(){
 return {source:async()=>({file:"original",meta:{edition:"246-en",version:"v1",chapter:4,page:8}}),
   open:async()=>({title:"Rubailer",chapters:[1,2],chapter:async()=>Array(25).fill("text")}),
   editionFor:()=>assert.fail("must use stored edition"),
   isCurrent:()=>true,isDirty:()=>true,confirmSwitch:()=>assert.fail("unexpected confirmation")};
}
test("Unopenable files and stale requests never prompt to discard work",async()=>{
 await assert.rejects(prepareStudioBook({...options(),open:async()=>{throw Error("invalid EPUB")}}),/invalid EPUB/);
 await assert.rejects(prepareStudioBook({...options(),open:async()=>({chapters:[1],chapter:async()=>{throw Error("broken chapter")}})}),/broken chapter/);
 let calls=0;
 assert.equal(await prepareStudioBook({...options(),isCurrent:()=>++calls<3}),null);
});
test("Cancel keeps the original session, approval returns a prepared replacement",async()=>{
 let called=0;
 const next=await prepareStudioBook({...options(),confirmSwitch:name=>{called++;assert.equal(name,"Rubailer");return false}});
 assert.equal(next,null);
 assert.equal(called,1);
 for(const override of [{confirmSwitch:()=>true},{isDirty:()=>false}]){
   const result=await prepareStudioBook({...options(),...override});
   assert.equal(result.edition,"246-en");
   assert.equal(result.version,"v1");
   assert.equal(result.chapter,1);
   assert.equal(result.page,1);
 }
});
