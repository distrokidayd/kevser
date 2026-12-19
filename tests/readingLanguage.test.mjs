import {test} from "node:test";
import assert from "node:assert/strict";
import {languageCode,readingPlan,verifiedReading,sourceLabel} from "../app/lib/readingLanguage.mjs";
const names={tr:"Türkçe",en:"English",fa:"فارسی",ar:"العربية",it:"Italiano"};
const row={id:"r",source_language:"Türkçe",content:"Gül",type:"commentary",status:"active"};
test("Native language comparisons accept codes and full language names",()=>{
 assert.deepEqual(readingPlan(row,"English",names),{source:"tr",to:"en",lookup:true});
 assert.equal(readingPlan({...row,source_language:"tr"},"Türkçe",names).lookup,false);
 assert.equal(languageCode("فارسی",names),"fa");
 assert.equal(languageCode("unknown",names),null);
 assert.equal(sourceLabel("tr"),"Türkçeden çevrildi");
});
test("Suggestions, suspended entries and media do not request text translation",()=>{
 for(const changes of [{type:"translation"},{type:"video"},{type:"audio"},{status:"suspended"},{content:" "}])
   assert.equal(readingPlan({...row,...changes},"English",names).lookup,false);
});
test("Only translations for this exact text, language and contribution are displayed",()=>{
 const t={target_language:"English",contribution_id:"r",translated_content:"Rose",original_content:"Gül"};
 assert.equal(verifiedReading(t,row,"English"),"Rose");
 for(const changes of [{original_content:"Gün"},{translated_content:" "},{target_language:"فارسی"},{contribution_id:"other"}])
   assert.equal(verifiedReading({...t,...changes},row,"English"),null);
});
