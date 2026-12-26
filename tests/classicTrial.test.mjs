import test from "node:test";
import assert from "node:assert/strict";
import {classicOffer,changeTrial,mergeTrial,trialIds,classicShelves,shelfPrices,stalePrice} from "../app/lib/classicTrial.mjs";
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
test("Bozuk fiyat ücretsiz edinime veya bekleyen tutara dönüşmez",()=>{
 for(const price_kurus of [undefined,null,-5,"0",1.2]){
   const ed={...catalog[2],price_kurus};
   const rows=mergeTrial([],[ed],[ed.id]);
   assert.equal(rows[0].status,"unknown");
   const [shelf]=classicShelves(rows,[{id:"1497"}]);
   assert.equal(shelf.groups.unknown.length,1);
   assert.equal(shelf.total,0);
 }
});
test("Fiyat değişikliği yalnız ilgili baskıda görünür",()=>{
 const a=catalog[2],b={...a,id:"1497-tr-ikinci"};
 const items=[{edition_id:a.id,status:"owned",classic_editions:a},{edition_id:b.id,status:"pending",classic_editions:{...b,price_kurus:0}}];
 const prices=shelfPrices(items);
 assert.equal(stalePrice(a,prices),false);
 assert.equal(stalePrice(b,prices),true);
 assert.equal(stalePrice(b,shelfPrices(items,[b])),false);
 assert.equal(stalePrice({...b,price_kurus:0},shelfPrices([], [b])),true);
 assert.equal(stalePrice(a,undefined),false);
});

import {currentShelf} from "../app/lib/classicTrial.mjs";
test("Ücretsiz ve bekleyen baskıların durumu yalnız açık kitaplık oturumuna aittir",()=>{
 const items=mergeTrial([],catalog,["1497-grc","1497-tr"]);
 assert.deepEqual(items.map(i=>i.status),["owned","pending"]);
 const snapshot={id:"a",sessionId:"first",items,trial:true};
 assert.equal(currentShelf(snapshot,"a","first"),snapshot);
 for(const pair of [["a","second"],["b","first"],["a",null],[null,null]])
   assert.equal(currentShelf(snapshot,...pair),null);
});

import {checkShelfOffer} from "../app/lib/classicTrial.mjs";
test("Rafta henüz bulunmayan baskının değişen fiyatı yeniden seçim gerektirir",async()=>{
 const db=(data,error=null)=>({from(table){
   assert.equal(table,"classic_editions");
   return {select:()=>({eq:(field,id)=>{
     assert.equal(field,"id");assert.equal(id,"1497-tr");
     return {maybeSingle:async()=>({data,error})};
   }})};
 }});
 const check=(shown,current)=>checkShelfOffer(db({id:"1497-tr",price_kurus:current}),"1497-tr",shown);
 for(const [a,b] of [[0,12000],[12000,0],[12000,13000]])assert.equal(await check(a,b),409);
 for(const n of [0,12000])assert.equal(await check(n,n),200);
 for(const n of [null,undefined,"0",-1,1.5]){
   assert.equal(await check(n,0),400);
   assert.equal(await check(0,n),503);
 }
 assert.equal(await checkShelfOffer(db(null),"1497-tr",0),404);
 assert.equal(await checkShelfOffer(db(null,true),"1497-tr",0),503);
});

import {watchClassicShelf} from "../app/lib/classicTrial.mjs";
test("Mobil kitaplık dönüşünde eski fiyat sorgusu iptal olur ve yalnız bir yeni sorgu açılır",async()=>{
 const doc=Object.assign(new EventTarget(),{hidden:true});
 const win=Object.assign(new EventTarget(),{document:doc});
 const pending=[];
 let price=null;
 const stop=watchClassicShelf(win,signal=>new Promise(resolve=>pending.push({signal,resolve})).then(value=>{
   if(!signal.aborted)price=value;
 }),()=>{price=null});
 function visible(show){doc.hidden=!show;doc.dispatchEvent(new Event("visibilitychange"))}
 function focus(){win.dispatchEvent(new Event("focus"))}
 function back(){win.dispatchEvent(Object.assign(new Event("pageshow"),{persisted:true}))}
 focus();back();
 assert.equal(pending.length,0);
 visible(true);focus();back();
 assert.equal(pending.length,1);
 visible(false);visible(true);
 assert.ok(pending[0].signal.aborted);
 pending[0].resolve(0);
 await new Promise(resolve=>setImmediate(resolve));
 focus();
 assert.equal(pending.length,2);
 pending[1].resolve(500);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(price,500);
 win.dispatchEvent(new Event("pagehide"));
 assert.equal(price,null);
 back();focus();
 assert.equal(pending.length,3);
 stop();pending[2].resolve(10);
 visible(false);visible(true);focus();back();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(price,null);
 assert.equal(pending.length,3);
});

import {pendingOffers} from "../app/lib/classicTrial.mjs";
test("Bekleyenlerin tutarı son katalog fiyatına göre değişir, ücretsiz baskı otomatik edinilmez",()=>{
 const original=catalog[2];
 const saved={edition_id:original.id,status:"pending",classic_editions:original};
 const books=[{id:original.work_id}];
 function check(editions,ids=[]){
   return classicShelves(mergeTrial(pendingOffers([saved],editions),editions,ids),books)[0];
 }
 assert.equal(check([{...original,price_kurus:3500}]).total,3500);
 const free={...original,price_kurus:0};
 assert.equal(check([free]).groups.free.length,1);
 assert.equal(check([free]).total,0);
 assert.equal(check([free],[original.id]).trial,true);
 for(const ed of [[],[{...free,language:"en"}],[{...free,work_id:"246"}],[{...free,price_kurus:null}]]){
   const shelf=check(ed,[original.id]);
   assert.equal(shelf.groups.unknown.length,1);
   assert.equal(shelf.total,0);
   assert.equal(shelf.trial,false);
 }
 assert.equal(saved.classic_editions.price_kurus,12000);
 assert.equal(saved.status,"pending");
 const owned={...saved,status:"owned"};
 assert.equal(pendingOffers([owned],[])[0].status,"owned");
});

test("Edinilmiş kitapta baskı kaybolursa okuma bağlantısı bekler, sahiplik korunur",()=>{
 const ed=catalog[2],books=[{id:ed.work_id}];
 const saved={edition_id:ed.id,status:"owned",classic_editions:ed};
 for(const rows of [[],[{...ed,language:"en"}],[{...ed,work_id:"246"}],[{...ed,price_kurus:null}]]){
   const items=mergeTrial(pendingOffers([saved],rows),rows,[ed.id]);
   assert.equal(items.length,1);
   assert.equal(items[0].status,"owned");
   assert.equal(classicShelves(items,books)[0].groups.unknown.length,1);
   const offer=classicOffer(ed,{trial:true,statuses:{[ed.id]:"owned"},prices:shelfPrices([],rows),
     unavailable:new Set(items.filter(row=>row.unavailable).map(row=>row.edition_id))},String);
   assert.equal(offer.readable,false);
   assert.equal(offer.download,false);
 }
 const updated=pendingOffers([saved],[{...ed,price_kurus:6500}]);
 assert.equal(classicShelves(updated,books)[0].groups.owned.length,1);
 assert.equal(saved.classic_editions.price_kurus,12000);
 assert.equal(saved.unavailable,undefined);
});
