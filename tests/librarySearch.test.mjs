import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {librarySearch,copySections,editionLabel} from "../app/lib/librarySearch.mjs";

const catalog=JSON.parse(readFileSync(new URL("../app/lib/klasikler.json",import.meta.url),"utf8"));
const items=[["1497","en","pending"],["1497","grc","owned"],["246","en","owned"]]
  .map(([work_id,language,status])=>({classic_editions:{work_id,language},status,edition_id:work_id+"-"+language}));
const copies=[{title:"Devlet",author:"Platon",language:"grc",seal_code:"private-code"}];
const search=(query="",language="")=>librarySearch(items,copies,catalog,{en:"English"},query,language);

test("Katalog adıyla arama mühürlü nüshanın dilini ve kimliğini korur",()=>{
  const books=["grc","en"].map(language=>({...copies[0],workId:"1497",language,editionId:"1497-"+language,verified:true}));
  const result=librarySearch([],books,catalog,{},"The Republic","grc");
  assert.deepEqual(result.copies.map(x=>x.editionId),["1497-grc"]);
  assert.ok(result.suggestions.includes("The Republic"));
  assert.deepEqual(librarySearch([],books,catalog,{},"","fa").suggestions,[]);
  assert.deepEqual(copySections(result.copies[0]).map(s=>s.suffix),[
    "?sekme=katkilar#kitap-bolumleri","?sekme=ceviriler#kitap-bolumleri"
  ]);
  for(const key of ["workId","language","verified","editionId"])
    assert.deepEqual(copySections({...books[0],[key]:null}),[]);
});

test("Eser ve yazar birlikte aranır, her bölümde seçilen dil korunur",()=>{
  const r=search("PLATON devlet","grc");
  assert.deepEqual(r.items.map(b=>b.edition_id),["1497-grc"]);
  assert.equal(r.copies.length,1);
  assert.equal(search("devlet","en").items[0].status,"pending");
  assert.equal(search("devlet","en").copies.length,0);
});
test("Türkçe harfler, özgün ad ve öneriler",()=>{
  assert.equal(search("omer hayyam").items[0].title,"Rubailer");
  assert.equal(search("REPUBLIC").items.length,2);
  assert.equal(search().suggestions.filter(s=>s==="Platon").length,1);
  assert.equal(search("private-code").copies.length,0);
});
test("Filtre kaldırılınca tüm nüshalar geri gelir",()=>{
  assert.equal(search("xyz").items.length,0);
  assert.equal(search().items.length,3);
  assert.equal(search().copies.length,1);
});

test("Aynı dilde baskı kodu kitap, mühür, çeviri ve medya taslaklarını ayırır",()=>{
  const codes=["1497-en-first","1497-en-second"];
  const shelf=codes.map(edition_id=>({...items[0],edition_id}));
  const sealed=codes.map(editionId=>({...copies[0],language:"en",workId:"1497",editionId}));
  const drafts=codes.map(editionId=>({editionId,title:"Devlet",language:"en",section:"Kitap IV"}));
  const comments=codes.map(edition=>({edition,title:"Devlet",language:"en",kind:"Ses",draftTitle:"Eğitim üzerine"}));
  const find=(text,lang="en")=>librarySearch(shelf,sealed,catalog,{},text,lang,drafts,[],comments);
  const r=find("DEVLET 1497-EN-SECOND");
  assert.deepEqual(r.items.map(i=>i.edition_id),codes.slice(1));
  assert.deepEqual(r.copies,[sealed[1]].map(b=>({...b,original:"The Republic"})));
  assert.deepEqual(r.drafts,[drafts[1]]);
  assert.deepEqual(r.comments,[comments[1]]);
  assert.equal(find("ses egitim").comments.length,2);
  assert.equal(find("kitap IV").drafts.length,2);
  assert.ok(r.suggestions.includes("Eğitim üzerine"));
  assert.ok(r.suggestions.includes(codes[1]));
  assert.ok(!r.suggestions.includes("private-code"));
  assert.deepEqual(find("","fa").suggestions,[]);
});

test("Raf, mühür ve taslakta aranabilen ortak baskı etiketi",()=>{
  for(const row of [{edition_id:"246-tr-b"},{editionId:"246-tr-b"},{edition:"246-tr-b"},{classic_editions:{id:"246-tr-b"}}])
    assert.equal(editionLabel(row)," · Baskı kodu 246-tr-b");
  assert.equal(editionLabel({editionId:"246-fa"})," · Baskı kodu 246-fa");
  for(const row of [{seal_code:"secret"},{edition:"popular-demo-tr"},{editionId:"246-fa?a"}])
    assert.equal(editionLabel(row),"");
});

import {libraryDestinations} from "../app/lib/librarySearch.mjs";
test("Profil araması deneme rafını ve mühürlü nüshayı ayrı sayar, bağlantıya mühür kodu girmez",()=>{
 const results=librarySearch([...items,{...items[1],trial:true}],copies,catalog,{},"Devlet","grc");
 const links=libraryDestinations(results);
 assert.deepEqual(links.map(([id,,count])=>[id,count]),[["hesap-klasikleri",1],["deneme-klasikleri",1],["muhurlu-nushalar",1]]);
 assert.ok(!JSON.stringify(links).includes("private-code"));
 assert.deepEqual(libraryDestinations(results,{shelfReady:false}),links.slice(2));
 assert.deepEqual(libraryDestinations(results,{booksReady:false}),links.slice(0,2));
 assert.deepEqual(libraryDestinations(search("bulunmayan")),[]);
});
