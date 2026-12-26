import test from "node:test";
import assert from "node:assert/strict";
import {classicOffer,classicState,mergeTrial} from "../app/lib/classicTrial.mjs";
const free={id:"246-en",price_kurus:0},paid={...free,price_kurus:12000};
test("Access is restricted until the priced edition is owned",()=>{
 assert.equal(classicState(paid,"pending").readable,false);
 assert.equal(classicState(paid,"owned").readable,true);
 assert.equal(classicState(free,"pending").group,"free");
 assert.equal(classicState(free,"owned").group,"owned");
 for(const price_kurus of [undefined,null,-1,"0"]){
  assert.equal(classicState({price_kurus},"pending").readable,false);
 }
});
test("Free conversion in preview neither duplicates nor changes the saved pending item",()=>{
 const row={edition_id:free.id,status:"pending",classic_editions:free};
 const selected=mergeTrial([row],[free],[free.id,free.id]);
 assert.equal(selected.length,1);
 assert.equal(selected[0].status,"owned");
 assert.equal(selected[0].trial,true);
 assert.equal(row.status,"pending");
 assert.deepEqual(mergeTrial([row],[free],[]),[row]);
 assert.deepEqual(mergeTrial([row],[paid],[free.id]),[row]);
});

test("Catalog and edition views never label unknown or stale prices as free",()=>{
 const library={statuses:{},prices:new Map()};
 const offer=ed=>classicOffer({source_kind:"catalog",...ed},library,n=>String(n));
 for(const price_kurus of [null,undefined,-1,"0",NaN]){
   const state=offer({...free,price_kurus});
   assert.equal(state.label,"Fiyat bilgisi alınamadı");
   assert.equal(state.download,false);
 }
 assert.equal(offer(free).label,"Ücretsiz");
 assert.equal(offer(free).download,true);
 assert.equal(offer({...free,source_kind:"private"}).download,false);
 assert.equal(offer(paid).label,"12000");
 assert.equal(offer(paid).download,false);
 library.prices.set(free.id,12000);
 assert.equal(offer(free).label,"Fiyatı yenileyin");
 assert.equal(offer(free).changed,true);
 assert.equal(offer(free).download,false);
 library.statuses[free.id]="owned";
 assert.equal(offer(free).changed,false);
 assert.equal(offer(free).readable,true);
});

test("Fiyat sorgusunda ve eksik katalogda okuma ile indirme birlikte bekler",()=>{
 const edition={...free,source_kind:"catalog"};
 for(const statuses of [{},{[edition.id]:"owned"}]){
   for(const state of [{loading:true},{error:true},{trial:true,prices:new Map()}]){
     const offer=classicOffer(edition,{statuses,...state},String);
     assert.equal(offer.download,false);
     assert.equal(offer.readable,false);
     assert.notEqual(offer.label,"Ücretsiz");
   }
 }
 const current=classicOffer(edition,{statuses:{},trial:true,prices:new Map([[free.id,0]])},String);
 assert.equal(current.download,true);
 assert.equal(current.readable,true);
 assert.equal(classicOffer(edition,{statuses:{},prices:new Map([[free.id,100]])},String).readable,false);
});
