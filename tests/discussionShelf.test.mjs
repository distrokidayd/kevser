import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {inScope,filterShelf,selectedVersion,openCover,artwork,publishers,figures,suggestions} from "../app/lib/discussionShelf.mjs";
const read=file=>JSON.parse(readFileSync(new URL("../app/lib/"+file+".json",import.meta.url)));
const books=[...read("klasikler"),...read("popularSamples").map(([title,author,,,,,,writer,id])=>({title,author,id,writer}))]
 .map((b,date)=>({...b,date,publisher:"kevser",...figures(null)}));
test("24 ayrı kapak ve tek yayınevi, Suhuflar iki listenin de dışında",()=>{
 assert.equal(books.length,24);
 assert.equal(new Set(artwork).size,24);
 assert.deepEqual(books.map(b=>b.id).sort(),[...artwork].sort());
 assert.equal(publishers.length,1);
 const all=[...books,{publisher:"kevser",type:"suhuf"}];
 assert.deepEqual(inScope(all,"platform"),books);
 assert.deepEqual(inScope(all,"kevser"),books);
 const future=[...all,{publisher:"nil"}];
 assert.equal(inScope(future,"platform").length,25);
 assert.equal(inScope(future,"kevser").length,24);
 assert.equal(inScope(future,"nil").length,1);
});
test("Baskı sayısı önce gelir, ilk baskılarda yorum sayısı belirler",()=>{
 const entries=[[1,7],[2,1],[1,28],[3,10],[2,4]].map(([number,count])=>({number,count}));
 assert.deepEqual(filterShelf(entries).map(b=>b.count),[10,4,1,28,7]);
 assert.deepEqual(filterShelf(entries,{number:"1"}).map(b=>b.count),[28,7]);
 assert.deepEqual(filterShelf(books,{sort:"az"}),filterShelf(books,{sort:"za"}).reverse());
 assert.deepEqual(filterShelf(books,{sort:"newest"}),filterShelf(books,{sort:"oldest"}).reverse());
 assert.equal(figures({number:3,count:4}).count,4);
 assert.equal(figures(null).count,null);
});
test("De ve Dev önerileri, yazar seçimi, dil ve baskı hedefi",()=>{
 assert.equal(suggestions(books,"DE")[0].name,"Devlet");
 assert.ok(suggestions(books,"De").some(b=>b.name==="Selim Derin"));
 assert.deepEqual(suggestions(books,"dev").map(b=>b.name),["Devlet"]);
 const author=suggestions(books,"Platon").find(o=>o.field==="author");
 assert.equal(filterShelf(books,{choice:author}).length,6);
 const work={versions:[{language:"en"},{language:"grc",original:true}]};
 assert.equal(selectedVersion(work,"").language,"grc");
 assert.equal(selectedVersion(work,"en").language,"en");
 assert.equal(filterShelf([work],{language:"tr"}).length,0);
});
test("Kapak ilk tıkta, dokunmayla veya Enter ile açılır, çift tık yeniden açmaz",()=>{
 assert.equal(openCover("mouse",1),true);
 assert.equal(openCover("mouse",2),false);
 assert.equal(openCover("touch",1),true);
 assert.equal(openCover("",0),true);
});
