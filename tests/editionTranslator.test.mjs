import test from "node:test";
import assert from "node:assert/strict";
import {credit,editionTranslator,selectedVersion,coverVersions} from "../app/lib/discussionShelf.mjs";
const en={work_id:"246",id:"246-en",language:"en",is_original:false};
test("Rubailer ve Devlet çevirmeni yalnız ilgili baskıya aittir",()=>{
 assert.equal(editionTranslator(en),"Edward Fitzgerald");
 assert.equal(credit("246",en),"Çev. "+editionTranslator(en));
 assert.equal(editionTranslator({...en,work_id:"1497",id:"1497-en"}),"B. Jowett");
});
test("Özgün metne, örneğe veya belirsiz baskıya çevirmen eklenmez",()=>{
 for(const e of [undefined,{}, {...en,is_original:true},{...en,language:"tr"},{...en,work_id:"popular"},{...en,work_id:"constructor"},{...en,is_original:null}])
   assert.equal(editionTranslator(e),null);
});
test("A second English edition does not inherit the first translator",()=>{
 assert.equal(editionTranslator({...en,id:"246-en-b"}),null);
 assert.equal(editionTranslator({...en,work_id:"1497"}),null);
});
test("A selected translation stays on its own cover and obeys the language filter",()=>{
 const book={id:"246",versions:[
   {language:"en",id:"246-en-b",href:"/en?baski=246-en-b"},
   {language:"fa",id:"246-fa",href:"/fa",original:true},
   {language:"en",id:"246-en",href:"/en"}]};
 assert.equal(coverVersions(book,"en").length,2);
 assert.equal(selectedVersion(book,"").id,"246-fa");
 assert.equal(selectedVersion(book,"en").id,"246-en");
 assert.equal(selectedVersion(book,"en","/en?baski=246-en-b").id,"246-en-b");
 assert.equal(selectedVersion(book,"fa","/en?baski=246-en-b").id,"246-fa");
 assert.equal(book.versions[0].id,"246-en-b");
});
