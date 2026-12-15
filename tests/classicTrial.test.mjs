import test from "node:test";
import assert from "node:assert/strict";
import {changeTrial,mergeTrial,trialIds} from "../app/lib/classicTrial.mjs";
import {librarySearch} from "../app/lib/librarySearch.mjs";
const catalog=["grc","en","tr"].map(language=>({id:"1497-"+language,work_id:"1497",language,price_kurus:language==="tr"?12000:0}));
test("Klasik denemesi hesapları ayırır, gerçek kitapları korur ve fiyatı katalogdan alır",()=>{
 const data=new Map();
 const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 for(const id of ["1497-grc","1497-en","1497-tr","1497-tr","missing"])changeTrial(storage,"a",id,true);
 assert.deepEqual(trialIds(storage,"b"),[]);
 assert.deepEqual(trialIds(storage,null),[]);
 const actual=[{edition_id:"1497-en",status:"owned",classic_editions:catalog[1]}];
 const read=()=>mergeTrial(actual,catalog,trialIds(storage,"a"));
 const rows=read();
 assert.deepEqual(rows.map(r=>[r.edition_id,r.status,!!r.trial]),[
  ["1497-tr","pending",true],["1497-grc","owned",true],["1497-en","owned",false]]);
 const found=librarySearch(rows,[],[{id:"1497",title:"Devlet"}],{},"Devlet","tr").items;
 assert.equal(found[0].trial,true);
 changeTrial(storage,"a","1497-tr",false);
 changeTrial(storage,"a","1497-en",false);
 assert.equal(read().length,2);
 assert.equal(read()[1],actual[0]);
});
test("Satın alınan baskı deneme bekleme kaydının yerini alır",()=>{
 const real={edition_id:"1497-tr",status:"owned",classic_editions:catalog[2]};
 assert.deepEqual(mergeTrial([real],catalog,["1497-tr"]),[real]);
});
