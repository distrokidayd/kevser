import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {librarySearch} from "../app/lib/librarySearch.mjs";

const catalog=JSON.parse(readFileSync(new URL("../app/lib/klasikler.json",import.meta.url),"utf8"));
const items=[["1497","en","pending"],["1497","grc","owned"],["246","en","owned"]]
  .map(([work_id,language,status])=>({classic_editions:{work_id,language},status,edition_id:work_id+"-"+language}));
const copies=[{title:"Devlet",author:"Platon",language:"grc",seal_code:"private-code"}];
const search=(query="",language="")=>librarySearch(items,copies,catalog,{en:"English"},query,language);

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
