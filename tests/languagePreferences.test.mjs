import {languagePreferences,saveTrialLanguages,trialLanguages,readingTranslation} from "../app/lib/languagePreferences.mjs";
test("Deneme dili aynı sekmedeki diğer üyeye geçmez",()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 const menus=["Türkçe","English"],names=[...menus,"Latina"];
 const form={nativeLanguage:"Latina",siteLanguage:"English",knownLanguages:["Latina","Türkçe"],role:"admin"};
 const saved=saveTrialLanguages(storage,"a",form,names,menus);
 assert.deepEqual(trialLanguages(storage,"a",names,menus),saved);
 assert.equal(saved.site_language,"English");
 assert.deepEqual(saved.known_languages,["Türkçe"]);
 assert.equal(trialLanguages(storage,"b",names,menus),null);
 assert.equal(trialLanguages(storage,"a",names,["Türkçe"]),null);
 assert.throws(()=>saveTrialLanguages(storage,null,form,names,menus));
});
test("Yalnız ilgili katkının seçilen dildeki dolu çevirisi gösterilir",()=>{
 const row={contribution_id:"1",target_language:"English",translated_content:"Test"};
 assert.equal(readingTranslation(row,"1","English"),"Test");
 for(const value of [null,{...row,translated_content:" "},{...row,target_language:"Türkçe"},{...row,contribution_id:"2"}])
  assert.equal(readingTranslation(value,"1","English"),null);
});
import {test} from "node:test";
import assert from "node:assert/strict";
const convert=body=>languagePreferences(body,["Türkçe","English","Latina"],["Türkçe","English"]);
test("Ana dil ve menü dili ayrı saklanır, yinelenen diller ve ilgisiz alanlar çıkarılır",()=>{
  assert.deepEqual(convert({nativeLanguage:"Latina",siteLanguage:"Türkçe",knownLanguages:["English","Latina","English"],role:"admin"}),
    {native_language:"Latina",site_language:"Türkçe",known_languages:["English"]});
});
test("Eksik ve desteklenmeyen dil verisi kaydedilmez",()=>{
  for(const item of [null,{}, {nativeLanguage:"Türkçe",knownLanguages:"English"},
    {nativeLanguage:"Türkçe",siteLanguage:"Latina"},{nativeLanguage:"Türkçe",knownLanguages:["x"]}])
    assert.equal(convert(item),null);
  assert.equal(convert({nativeLanguage:"English"}).site_language,"English");
});
