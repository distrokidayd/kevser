import test from "node:test";
import assert from "node:assert/strict";
import {editionChoices} from "../app/lib/editionChoices.mjs";
import {saveWritten,readWritten} from "../app/lib/writtenDrafts.mjs";

test("Distinct translations in one language stay separate and scoped to this work",()=>{
 const items=["fa","tr","tr"].map((language,i)=>({id:"book-"+i,language,work_id:1,is_original:i===0}));
 items.push({id:"unrelated",work_id:2,language:"tr"});
 const choices=editionChoices(items,"book-0",{tr:"Türkçe"});
 assert.deepEqual([...choices.keys()],["book-1","book-2"]);
 assert.equal(choices.get("book-2"),"Türkçe · Çeviri · book-2");
 assert.equal(editionChoices(items,"missing",{}).size,0);
 assert.match(editionChoices(items,"book-1",{}).get("book-0"),/Özgün baskı/);
});
test("A removed edition triggers a warning count without changing the saved draft",()=>{
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 const links=["book-1","book-2"];
 const version=saveWritten(storage,"user","book-0",{kind:"Şerh",otherKind:"",title:"Gül",body:"Metin",summary:"",language:"Türkçe",scope:"all",section:"",ranges:[],links},links);
 let missing=0;
 const read=allowed=>readWritten(storage,"user","book-0",version,allowed,n=>{missing+=n});
 assert.deepEqual(read(["book-2"]).links,["book-2"]);
 assert.deepEqual(read(links).links,links);
 assert.equal(missing,1);
});
