import test from "node:test";
import assert from "node:assert/strict";
import {draftKind,pptxType,packMedia,unpackMedia} from "../app/lib/mediaDraft.mjs";
import {mediaKind} from "../app/lib/localMedia.mjs";
for(const [type,name,kind] of [[pptxType,"ders.PPTX","slides"],["image/gif","gül.gif","image"]]){
 test(name+" remains local and retains original bytes",async()=>{
   const file=new File(["sample"],name,{type});
   assert.equal(draftKind(file),kind);
   assert.equal(mediaKind(file),null);
   const blob=packMedia({edition:"246-fa",section:"1",description:"",note:"test",file});
   const restored=await unpackMedia(blob,"246-fa");
   assert.equal(await restored.file.text(),"sample");
   assert.equal(restored.file.type,type);
   assert.equal(restored.file.name,name);
 });
}
test("Macro presentation extensions are excluded",()=>assert.equal(draftKind({name:"file.pptm",size:123,type:pptxType}),null));
