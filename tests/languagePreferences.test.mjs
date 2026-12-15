import {languagePreferences} from "../app/lib/languagePreferences.mjs";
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
