import test from "node:test";
import assert from "node:assert/strict";
import {editionShelf} from "../app/lib/editionShelf.mjs";

test("Published covers stay ordered even if a translation has no visible entries",()=>{
 const r={edition:5,archive:[{edition:4},{edition:2},{edition:3}],threshold:75,waiting:60,remaining:15};
 const rows=[{edition:2,status:"active",score:1},{edition:3,status:"suspended",score:100},
             {edition:2,status:"active",score:25},{edition:4,status:"active",score:10}];
 const shelf=editionShelf(r,rows);
 assert.deepEqual(shelf.archive.map(b=>[b.number,b.list.map(i=>i.score)]),[[2,[25,1]],[3,[]],[4,[10]]]);
 assert.equal(shelf.current,5);
 assert.equal(shelf.progress.remaining,15);
 assert.equal(rows[0].score,1);
});
test("No duplicate published cover while the progress request refreshes",()=>{
 assert.equal(editionShelf(null,[]).current,2);
 const result=editionShelf({edition:3,threshold:60},[{edition:3,status:"active",score:1}]);
 assert.equal(result.current,4);
 assert.equal(result.progress,null);
});

import {readSelectionProgress} from "../app/lib/editionShelf.mjs";
test("Katkı sayısı sabitken yeni nitelikli puan okunur, geciken eski yanıt yok sayılır",async()=>{
 const first=new AbortController(),next=new AbortController(),results=[];
 const receive=data=>results.push(data);
 let finish;
 const delayed=readSelectionProgress("platon-devlet",first.signal,receive,()=>new Promise(resolve=>{finish=resolve}));
 first.abort();
 const response=waiting=>({ok:true,json:async()=>exampleSelection(waiting)});
 let options;
 await readSelectionProgress("platon-devlet",next.signal,receive,async(url,init)=>{options=init;return response(40)});
 finish(response(39));await delayed;
 assert.equal(options.cache,"no-store");
 assert.deepEqual(results.map(r=>r.waiting),[40]);
 assert.equal(editionShelf(results[0],[]).progress.remaining,0);
 await readSelectionProgress("platon-devlet",next.signal,receive,async()=>({ok:false}));
 assert.equal(results.at(-1),false);
});

import {exampleSelection} from "../app/lib/editionShelf.mjs";
test("Örnek baskıda 90 katkıdan 40 nitelikli olunca 20 yer açılır, arşive kayıt eklenmez",()=>{
 for(const n of [0,39,40,41,90]){
   const round=exampleSelection(n);
   assert.equal(round.remaining,Math.max(40-n,0));
   assert.equal(round.places,20);
   assert.equal(round.total,90);
   assert.deepEqual(editionShelf(round,[]).archive,[]);
 }
 assert.equal(exampleSelection(-1).waiting,0);
 assert.equal(exampleSelection(91).waiting,90);
 assert.equal(exampleSelection().waiting,39);
});

import {refreshSelection} from "../app/lib/editionShelf.mjs";
test("Eşik yenilenirken arşiv kalır, eski koşullar yeni baskıya taşınmaz",()=>{
 const initial=refreshSelection(null,"a",{edition:3,minimumMain:200,minimumOverall:300,archive:[{edition:2}]});
 for(const result of [null,false]){
   const state=refreshSelection(initial,"a",result);
   const shelf=editionShelf(state,[]);
   assert.equal(shelf.progress,null);
   assert.equal(shelf.current,3);
   assert.deepEqual(shelf.archive.map(item=>item.number),[2]);
   assert.equal(state.minimumMain,undefined);
 }
 const updated=refreshSelection(initial,"a",{edition:3,minimumMain:250,minimumOverall:350,archive:null});
 assert.equal(editionShelf(updated,[]).progress.minimumMain,250);
 assert.equal(editionShelf(updated,[]).archive.length,1);
 assert.deepEqual(refreshSelection(initial,"b",false).archive,[]);
});

import {publicationChoices} from "../app/lib/editionShelf.mjs";
test("Baskı filtresi tüm yayımlanmış kapakları korur ve yalnız seçili dilin görünür katkılarını sayar",()=>{
 const round={edition:4,archive:[{edition:2},{edition:3}]};
 const tr=[{edition:2,status:"active"},{edition:3,status:"suspended"}];
 const fa=[{edition:3,status:"active"},{edition:3,status:"active"}];
 assert.deepEqual(publicationChoices(round,tr),[{number:3,count:0},{number:2,count:1}]);
 assert.deepEqual(publicationChoices(round,fa),[{number:3,count:2},{number:2,count:0}]);
 assert.deepEqual(publicationChoices(null,tr),[{number:2,count:1}]);
 assert.deepEqual(round.archive,[{edition:2},{edition:3}]);
});

import {selectionCounter} from "../app/lib/editionShelf.mjs";
test("Seçim sayacı toplam katkıdan bağımsızdır ve yalnız tutarlı tur bilgisi gösterir",()=>{
 const round=exampleSelection(39);
 for(const patch of [{waiting:90},{remaining:0},{places:45},{minimumMain:null},{minimumOverall:-1},
    {threshold:0},{waiting:"39"},{archive:[{edition:2}]},{archive:{}}])
   assert.equal(selectionCounter({...round,...patch}),false);
 assert.equal(selectionCounter(round).remaining,1);
 assert.equal(selectionCounter(exampleSelection(41)).places,20);
 const next={edition:4,threshold:75,waiting:80,places:38,remaining:0,
   minimumMain:0,minimumOverall:500,archive:[{edition:3}]};
 assert.deepEqual(selectionCounter(next),next);
 assert.equal(selectionCounter({...next,places:37}),false);
});
test("Eksik sayaç cevabında arşiv korunur, eşik aşılmış gibi gösterilmez",async()=>{
 const prev={edition:3,bookSlug:"x",archive:[{edition:2}]};
 let state;
 await readSelectionProgress("x",new AbortController().signal,result=>{state=refreshSelection(prev,"x",result)},
   async()=>({ok:true,json:async()=>({edition:3,waiting:60})}));
 assert.equal(state.refreshState,"failed");
 assert.equal(editionShelf(state,[]).progress,null);
 assert.deepEqual(state.archive,prev.archive);
});
