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

import {languageReader} from "../app/lib/languagePreferences.mjs";
test("Eski dil isteği ve kapanmış oturum yeni seçimi değiştiremez",async()=>{
 const requests=[],results=[];
 const reader=languageReader(signal=>new Promise(resolve=>requests.push({resolve,signal})),value=>results.push(value));
 const first=reader.reload(),second=reader.reload();
 assert.ok(requests[0].signal.aborted);
 requests[1].resolve({siteLanguage:"English",nativeLanguage:"Latina"});
 await second;
 requests[0].resolve({siteLanguage:"Türkçe"});
 await first;
 const last=reader.reload();
 reader.close();
 requests[2].resolve({siteLanguage:"Deutsch"});
 await last;
 await reader.reload();
 assert.equal(requests.length,3);
 assert.deepEqual(results,[{siteLanguage:"English",readingLanguage:"Latina"}]);
});
test("Başarısız sorgu önceki üyenin dilini taşımaz",async()=>{
 let value;
 const reader=languageReader(async()=>{throw Error("test")},v=>{value=v});
 await reader.reload();
 assert.deepEqual(value,{siteLanguage:"Türkçe",readingLanguage:"Türkçe"});
});

import {profileLanguages} from "../app/lib/languagePreferences.mjs";
test("Profil dil kodları okuma dili ve menü seçenekleriyle ayrı eşleşir",()=>{
 const labels={tr:"Türkçe",en:"English",ms:"Bahasa Melayu",la:"Latina"};
 const menus=["Türkçe","English","Malay"];
 const profile=fields=>profileLanguages(fields,labels,menus);
 assert.deepEqual(profile({native_language:"LA",site_language:"en",known_languages:["tr","Türkçe","la","ms","Malay"]}),
   {nativeLanguage:"Latina",siteLanguage:"English",knownLanguages:["Türkçe","Bahasa Melayu"]});
 assert.equal(profile({native_language:"la"}).siteLanguage,"Türkçe");
 assert.equal(profile({native_language:"Malay"}).nativeLanguage,"Bahasa Melayu");
 assert.equal(profile({native_language:"ms"}).siteLanguage,"Malay");
 assert.equal(profile({site_language:"English",native_language:"tr"}).nativeLanguage,"Türkçe");
 assert.equal(profile(null).nativeLanguage,"");
});
