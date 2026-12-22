import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {popularHref,popularOffer,popularTotal,readPopular,changePopular,renderPopular} from "../app/lib/popularLibrary.mjs";
import {librarySearch} from "../app/lib/librarySearch.mjs";

const samples=JSON.parse(readFileSync(new URL("../app/lib/popularSamples.json",import.meta.url),"utf8"));
const html=readFileSync(new URL("../design/popular.html",import.meta.url),"utf8");
function open(storage,member){
  const script=renderPopular(html,samples,member).split("<script>")[1].split("</script>")[0];
  class Element{
    style={setProperty(){}};
    value="";selectedIndex=0;children=[];nodes=new Map();
    append(...items){this.children.push(...items)}
    replaceChildren(){this.children=[];this.textContent=""}
    querySelector(key){if(!this.nodes.has(key))this.nodes.set(key,new Element());return this.nodes.get(key)}
    querySelectorAll(key){return [this.querySelector(key+1),this.querySelector(key+2)]}
    getElementById(id){return this.querySelector("#"+id)}
    createElement(){return new Element()}
    showModal(){this.open=true}
    close(){this.open=false}
    setAttribute(){}before(){}focus(){}scrollIntoView(){}
  }
  const document=new Element();
  const window={top:{location:{assign(url){document.url=url}}},addEventListener(event,fn){document[event]=fn}};
  runInNewContext(script,{window,document,Option:Element,sessionStorage:storage});
  document.nodes.set("test",document);
  return key=>document.querySelector(key);
}
test("Katalog, eser ve örnek profil rafı aynı sekmenin seçimlerini paylaşır",()=>{
 let value=null;
 const storage={getItem:key=>{assert.equal(key,"kevser:demo:popular:v2:guest");return value},setItem:(key,v)=>{assert.equal(key,"kevser:demo:popular:v2:guest");value=v}};
 const get=open(storage);
 get("section").children[1].querySelectorAll("button")[0].onclick();
 changePopular(storage,samples,samples[0][0],true);
 const books=changePopular(storage,samples,samples[2][0],true);
 assert.equal(books.reduce((sum,b)=>sum+b.price,0),155);
 assert.equal(books.filter(b=>!b.price).length,1);
 const results=librarySearch([],[],[],{},"ruzgar","tr",[],books);
 assert.equal(results.popular[0].href,"/tr/books/ada-ural/ruzgarin-defteri/tr");
 assert.ok(results.suggestions.includes("Ekin Tuna"));
 assert.equal(results.items.length,0);
 changePopular(storage,samples,samples[0][0],false);
 get("test").pageshow({persisted:true});
 assert.equal(get("#total").textContent,"Örnek toplam · 65 ₺");
 assert.equal(readPopular(storage,samples).length,2);
});
test("Örnek rafta tanımsız ve yinelenen seçimler sayılmaz",()=>{
 const item=samples[1][0];
 assert.equal(readPopular({getItem:()=>JSON.stringify([item,item,"eski"])},samples).length,1);
 assert.throws(()=>readPopular({getItem:()=>"{}"},samples));
});
test("Ücretsiz kitap ve bekleyenler ayrılır, tanıtımdan ekleme ve çıkarma toplamı günceller",()=>{
  let saved=null;
  const storage={getItem:()=>saved,setItem:(_,value)=>{saved=value}};
  let get=open(storage);
  const actions=index=>get("section").children[index].querySelectorAll("button");
  actions(1)[0].onclick();
  assert.equal(get("#owned").children.length,1);
  assert.equal(get("#total").textContent,"");
  actions(0)[0].onclick();
  get("#pending").children[0].children[0].onclick();
  assert.equal(get("dialog").open,true);
  assert.equal(get("#choose").disabled,true);
  get("dialog").close();
  assert.equal(actions(0)[0].disabled,true);
  actions(2)[0].onclick();
  assert.equal(get("#total").textContent,"Örnek toplam · 155 ₺");
  get=open(storage);
  assert.equal(get("#pending").children.length,2);
  get("#pending").children[0].children[2].onclick();
  assert.equal(get("#total").textContent,"Örnek toplam · 65 ₺");
  assert.equal(actions(0)[0].disabled,false);
  assert.equal(get("#owned").children.length,1);
});
test("Dört eser ayrı adrese gider, geri dönülünce raf güncellenir",()=>{
  let saved=null;
  const get=open({getItem:()=>saved});
  const urls=new Set();
  for(const [index,item] of samples.entries()){
    get("section").children[index].querySelectorAll("button")[1].onclick();
    assert.equal(get("test").url,"/tr/books/"+item[7]+"/"+item[8]+"/tr");
    urls.add(get("test").url);
  }
  assert.equal(urls.size,4);
  saved=JSON.stringify([samples[0][0],samples[1][0]]);
  get("test").pageshow({persisted:true});
  assert.equal(get("#total").textContent,"Örnek toplam · 90 ₺");
  assert.equal(get("#owned").children.length,1);
});
test("Depolama kapalıysa açık sayfa çalışır ve okuru bilgilendirir",()=>{
  const get=open({});
  get("section").children[0].querySelectorAll("button")[0].onclick();
  assert.match(get("#notice").textContent,/yenilenince/);
  assert.equal(get("#pending").children.length,1);
});

import {bookmark,markPage} from "../app/lib/sampleBookmark.mjs";
test("Aynı sekmede iki üye ve misafir katalog, raf ve okuma konumunu ayrı tutar",()=>{
 const work=samples[0][8];
 const data=new Map([["kevser:demo:popular:v1",JSON.stringify([samples[2][0]])],["kevser:demo:reading:v1:"+work,"3"]]);
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const users=[null,"guest","reader:2"];
 for(const [i,user] of users.entries()){
   const get=open(storage,user);
   assert.equal(get("#owned").children.length+get("#pending").children.length,0);
   assert.equal(bookmark(storage,work,3,user),0);
   get("section").children[i].querySelectorAll("button")[0].onclick();
   markPage(storage,work,3,i+1,user);
 }
 for(const [i,user] of users.entries()){
   assert.deepEqual(readPopular(storage,samples,user).map(b=>b.title),[samples[i][0]]);
   assert.equal(bookmark(storage,work,3,user),i+1);
   const get=open(storage,user);
   assert.equal(get("#total").textContent,samples[i][3]?"Örnek toplam · "+samples[i][3]+" ₺":"");
 }
 changePopular(storage,samples,samples[1][0],false,"guest");
 assert.equal(readPopular(storage,samples,"guest").length,0);
 assert.equal(readPopular(storage,samples,null).length,1);
 assert.equal(data.get("kevser:demo:reading:v1:"+work),"3");
});
test("Popüler örnekler ayrı okuma konumları tutar, seçim ve ödeme durumunu değiştirmez",()=>{
 const pages=JSON.parse(readFileSync(new URL("../app/lib/popularPages.json",import.meta.url),"utf8"));
 const data=new Map();
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 for(const [i,item] of samples.entries()){
   const work=popularHref(item),count=pages[work].length;
   assert.equal(count,3);
   assert.ok(pages[work].every(t=>t.trim().length>50));
   assert.equal(bookmark(storage,work,count),0);
   markPage(storage,work,count,1+i%3);
   assert.throws(()=>markPage(storage,work,count,count+1));
   assert.throws(()=>markPage(storage,work,count,0));
 }
 assert.equal(readPopular(storage,samples).length,0);
 for(const item of samples)changePopular(storage,samples,item[0],true);
 const shelf=readPopular(storage,samples);
 assert.equal(shelf.reduce((sum,b)=>sum+b.price,0),200);
 for(const [i,book] of shelf.entries()){
   const work=book.textKey;
   assert.equal(bookmark(storage,work,pages[work].length),1+i%3);
   assert.equal(bookmark({getItem:()=>"99"},work,3),0);
 }
});

test("Aynı başlığın farklı dil ve yazarlardaki baskıları ayrı raf kayıtlarıdır",()=>{
 const tr=samples[0],en=[...tr,"en"],other=[...tr];
 other[7]="baska-yazar";
 const catalog=[tr,en,other];
 let raw=JSON.stringify([tr[0]]);
 const storage={getItem:()=>raw,setItem:(k,v)=>{raw=v}};
 assert.deepEqual(readPopular(storage,[tr,en]).map(b=>b.language),["tr"]);
 assert.deepEqual(readPopular(storage,catalog),[]);
 const url="/tr/books/"+tr[7]+"/"+tr[8]+"/";
 const [english]=changePopular(storage,catalog,url+"en",true);
 assert.equal(english.language,"en");
 assert.equal(english.textKey,url+"en");
 assert.equal(changePopular(storage,catalog,url+"tr",true).length,2);
 assert.deepEqual(changePopular(storage,catalog,url+"en",false).map(b=>b.href),[url+"tr"]);
});

test("Örnek fiyatı doğrulanamayan baskı ücretsiz sayılmaz ve raftan çıkarılabilir",()=>{
 const row=[...samples[0]],catalog=[row];
 let raw="[]";
 const storage={getItem:()=>raw,setItem:(key,value)=>{raw=value}};
 row[3]=0;
 assert.equal(popularOffer(row[3]).group,"free");
 changePopular(storage,catalog,row[0],true);
 row[3]=19.95;
 assert.equal(popularOffer(row[3]).group,"pending");
 for(const price of [null,undefined,"0",-1,1.001,Infinity,21474836.48]){
   row[3]=price;
   assert.equal(popularOffer(readPopular(storage,catalog)[0].price).group,"unknown");
   assert.throws(()=>changePopular(storage,catalog,row[0],true),/Fiyat/);
 }
 assert.deepEqual(changePopular(storage,catalog,row[0],false),[]);
 assert.equal(popularTotal([0,0.1,0.2,null,-1].map(price=>({price}))),0.3);
});

test("Aynı isimli eserlerde örnek metin ve eski ayraç yalnız doğru yazar ve dilde açılır",()=>{
 const pages=JSON.parse(readFileSync(new URL("../app/lib/popularPages.json",import.meta.url),"utf8"));
 const first=samples[0], other=[...first], en=[...first,"en"];
 other[7]="ikinci-yazar";
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const catalog=[first,other,en];
 markPage(storage,first[8],3,2,"a");
 for(const row of catalog)changePopular(storage,catalog,popularHref(row),true,"a");
 const books=readPopular(storage,catalog,"a");
 assert.deepEqual(books.map(b=>!!pages[b.textKey]),[true,false,false]);
 assert.deepEqual(books.map(b=>bookmark(storage,b.textKey,3,"a")),[2,0,0]);
 for(const [i,b] of books.entries())markPage(storage,b.textKey,3,i+1,"a");
 assert.deepEqual(books.map(b=>bookmark(storage,b.textKey,3,"a")),[1,2,3]);
 assert.deepEqual(books.map(b=>bookmark(storage,b.textKey,3,"b")),[0,0,0]);
});
