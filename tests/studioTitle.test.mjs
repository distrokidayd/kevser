import test from "node:test";
import assert from "node:assert/strict";
import {hasStudioChanges,discardParagraph} from "../app/lib/studioEdit.mjs";
const parts=[{value:"Gül"}];
test("A pending title survives reverting or cancelling a paragraph",()=>{
 const dirty={current:hasStudioChanges("Rubailer","Rubailer II",false,parts,["Gül"])};
 assert.equal(dirty.current,true);
 assert.ok(discardParagraph(parts,["Yeni"],hasStudioChanges("Rubailer","Rubailer II",false),dirty,()=>true));
 assert.equal(dirty.current,true);
});
test("Restoring or saving a title only clears its own edits",()=>{
 assert.equal(hasStudioChanges("Eser"," Eser ",false),false);
 assert.equal(hasStudioChanges("Eser","Eser",true),true);
 assert.equal(hasStudioChanges("Eser","Eser",false,parts,["Yeni"]),true);
 assert.equal(hasStudioChanges("Eser II","Eser II",false),false);
});
