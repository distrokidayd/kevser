import test from "node:test";
import assert from "node:assert/strict";
import {credit,editionTranslator} from "../app/lib/discussionShelf.mjs";
const en={work_id:"246",id:"246-en",language:"en",is_original:false};
test("Rubailer ve Devlet çevirmeni yalnız ilgili baskıya aittir",()=>{
 assert.equal(editionTranslator(en),"Edward Fitzgerald");
 assert.equal(credit("246",en),"Çev. "+editionTranslator(en));
 assert.equal(editionTranslator({...en,work_id:"1497"}),"B. Jowett");
});
test("Özgün metne, örneğe veya belirsiz baskıya çevirmen eklenmez",()=>{
 for(const e of [undefined,{}, {...en,is_original:true},{...en,language:"tr"},{...en,work_id:"popular"},{...en,work_id:"constructor"},{...en,is_original:null}])
   assert.equal(editionTranslator(e),null);
});
