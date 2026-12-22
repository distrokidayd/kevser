import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {renderSuhuf} from "../app/lib/suhufReader.mjs";
import {packSuhuf} from "../scripts/offlineSuhuf.mjs";
const html=readFileSync(new URL("../design/suhuf.html",import.meta.url),"utf8");
function open(storage={},window,navigator={},pageHtml=html){
  class Element{
    style={};
    children=[];
    append(child){this.children.push(child)}
    replaceChildren(){this.children=[]}
    addEventListener(name,fn){this[name]=fn}
    setAttribute(name,value){this[name]=value}
    focus(){} scrollIntoView(){}
  }
  const nodes={},nav=[new Element(),new Element()];
  const el=id=>nodes[id]??=new Element();
  const bundle=pageHtml.match(/<script type="application\/json" id="localBundle">([\s\S]*?)<\/script>/);
  if(bundle)el("localBundle").textContent=bundle[1];
  const document={getElementById:el,querySelector:el,querySelectorAll:()=>nav,
    createElement:()=>new Element(),addEventListener:(name,fn)=>{nodes[name]=fn}};
  const state=runInNewContext(pageHtml.split("<script>")[1].split("</script>")[0]+
    ";({current:()=>[volume,day,page].join('-'),move,sequences,localBooks,fragment,follow,sourceLink,localSurah})",{document,localStorage:storage,window,navigator,URL,Blob,atob});
  return {...state,nav,el};
}
test("Tek HTML iki cildi dosya seçmeden açar, yerel kitaptan kod çalıştırmaz",()=>{
 const books=open().sequences.map((list,i)=>",pages="+JSON.stringify(["title",...list.map(({day,page})=>
   "<h1>"+day+(i?" Eylül 2026":" Ocak 2022")+(page===1?"":" · "+page)+'</h1><article id="post"><p>Metin '+i+
   '</p><img src="media/a.jpg"></article></script><script>throw Error()</script>')])+";untrustedCode()");
 const copy=packSuhuf([...books].reverse(),()=>Buffer.from("image"));
 assert.equal(copy.includes("untrustedCode()"),false);
 assert.equal(copy.split("<script>").length,2);
 const view=open({},undefined,{},copy);
 assert.equal(view.el("chooseBook").hidden,true);
 assert.equal(view.el("forget").hidden,true);
 const body=view.el("bodytext");
 assert.equal(body.children[1].textContent,"Metin 0");
 assert.match(body.children[2].src,/^blob:/);
 view.nav[1].onclick();
 assert.equal(body.children[1].textContent,"Metin 1");
 view.move(1);view.nav[0].onclick();view.nav[1].onclick();
 assert.equal(view.current(),"1-2-2");
 assert.throws(()=>packSuhuf(books,()=>null),/Eksik/);
 assert.throws(()=>packSuhuf([books[0],books[0]],()=>Buffer.from("img")),/iki kez/);
});
test("Sûre adı, yazım farkı ve video kimliği karşılaştırılır, çelişki veya belirsizlikte öneri yapılmaz",()=>{
 const {localSurah}=open();
 const a={key:"ala",ids:["abcdefghijk"]},b={key:"beled",ids:["9876543210a"]};
 const lookup=(title,id="00000000000",extra="",library=[a,b])=>localSurah(new URL("https://youtu.be/"+id),
   '<p>'+title+'</p><a class="kaynak" href="https://youtu.be/'+id+'">Kaynak</a>'+extra,library);
 assert.equal(lookup("A’lâ Süresi"),a);
 assert.equal(lookup("Beled Suresi - Maher al Muaiqly @YouTube aracılığıyla"),b);
 assert.equal(lookup("Kayıt","abcdefghijk"),a);
 assert.equal(lookup("Beled Suresi","abcdefghijk"),null);
 assert.equal(lookup("Beled Suresi hakkında bir konuşma"),null);
 assert.equal(lookup("Ala Suresi","00000000000",'<a class="kaynak">Başka kaynak</a>'),null);
 assert.equal(lookup("Ala Suresi","00000000000","",[a,a]),null);
 assert.equal(lookup("Başka bir video"),null);
});
test("Yerel sûre videosu doğru yanıtta ve kaynak adresinin üzerindedir",()=>{
 const books=open().sequences.map((list,i)=>",pages="+JSON.stringify(["title",...list.map(({day,page})=>
   "<h1>"+day+(i?" Eylül 2026":" Ocak 2022")+(page===1?"":" · "+page)+'</h1><article id="post"><details><summary>Özet</summary>'+
   '<p>Beled Sûresi</p><a class="kaynak" href="https://youtu.be/abcdefghijk?t=92">Kaynak</a></details></article>')]));
 const copy=packSuhuf(books,()=>null,[{key:"beled",file:"090 - Beled.mp4",ids:["abcdefghijk"]}]);
 const view=open({},undefined,{},copy);
 const reply=view.el("bodytext").children[1];
 const [video,source]=reply.children.slice(-2);
 assert.equal(decodeURIComponent(video.src),"./Köhne Kandil/090 - Beled.mp4");
 assert.equal(video.controls,true);
 assert.equal(video.preload,"none");
 assert.equal(source.href,"https://youtu.be/abcdefghijk?t=92");
 assert.ok(!reply.open);
});
test("Kaynak adresi ve video süresi ilgili kapalı yanıtın içinde korunur",async()=>{
 const {el,sequences}=open();
 const rows=sequences[0].map(({day,page})=>'<h1>'+day+' Ocak 2022'+(page>1?' · '+page:'')+'</h1><article id="post">'+
   '<div class="main"><span class="label">10.00</span><p>Ana metin</p><a class="label" href="https://x.com/test/status/123">X</a></div>'+
   '<div class="reply late"><span class="label">11.00</span><details><summary>Özet</summary><p>Yanıt</p>'+
   '<figure><iframe src="https://example.org"></iframe><a class="kaynak" target="_top" rel="opener" href="https://www.youtube.com/watch?v=abcdefghijk&amp;t=252s">Kaynak</a></figure>'+
   '<a class="kaynak" href="https://x.com/test/status/789">Kaynak</a>'+
   '<a class="label" href="https://x.com/test/status/456">X</a></details></div></article>');
 const input=el("bookfile");
 input.files=[{size:100,text:async()=>',pages='+JSON.stringify(["title",...rows])}];
 await input.onchange({target:input});
 const [,main,reply]=el("bodytext").children;
 assert.equal(main.children.at(-1).href,"https://x.com/test/status/123");
 assert.equal(reply.children.length,2);
 const details=reply.children[1];
 assert.ok(!details.open);
 const [video,quoted,own]=details.children.slice(2);
 assert.equal(video.href,"https://www.youtube.com/watch?v=abcdefghijk&t=252s");
 assert.equal(video.target,"_blank");
 assert.equal(video.rel,"noopener noreferrer");
 assert.equal(quoted.textContent,"Kaynak · X ↗");
 assert.equal(own.href,"https://x.com/test/status/456");
});
test("Yalnız doğrudan X gönderisi ve YouTube video adresleri geçerlidir",()=>{
 const {sourceLink}=open();
 const tag=url=>'<a class="kaynak" href="'+url+'">Yanıltıcı başlık</a>';
 for(const url of ["javascript:void(0)","http://x.com/test/status/1","https://x.com.example.org/user/status/1",
   "https://user@x.com/test/status/1","https://x.com/test","https://youtube.com/redirect",
   "https://youtu.be/short","https://www.youtube.com/watch?v=abcdefghijk&v=abcdefghijk"])
   assert.equal(sourceLink(tag(url)),null);
 assert.equal(sourceLink(tag("https://youtu.be/abcdefghijk?si=abc")).textContent,"YouTube’da aç ↗");
});
test("Yerel medya yalnız seçilen ciltte görünür ve sayfa değişince eski adresler bırakılır",async()=>{
 const {el,sequences,move}=open();
 const rows=sequences[0].map(({day,page})=>'<h1>'+day+' Ocak 2022'+(page>1?' · '+page:'')+'</h1><article id="post">'+
  '<div class="main"><span class="label">10.00</span><p>Başlık</p><img src="media/ornek%201.jpg" onerror="run()"></div>'+
  '<div class="reply late"><span class="label">11.00</span><details><summary>Özet</summary><p>Yanıt</p>'+
  '<video controls poster="https://example.org/poster" src="alintilar/a.mp4"></video></details></div></article>');
 const input=el("bookfile");
 input.files=[{size:100,text:async()=>',pages='+JSON.stringify(["title",...rows])}];
 await input.onchange({target:input});
 const choose=files=>el("mediaFiles").onchange({target:{files}});
 const image=new File(["img"],"ornek 1.jpg",{type:"image/jpeg"});
 const video=new File(["vid"],"a.mp4",{type:"video/mp4"});
 choose([image,image,new File(["bad"],"a.mp4",{type:"text/html"})]);
 assert.equal(el("missingList").children.length,2);
 choose([image]);choose([video]);
 assert.equal(el("missing").hidden,true);
 const [,main,reply]=el("bodytext").children;
 const photo=main.children.at(-1),clip=reply.children[1].children.at(-1);
 assert.match(photo.src,/^blob:/);assert.match(clip.src,/^blob:/);
 assert.equal(clip.controls,true);assert.equal(clip.poster,undefined);
 assert.ok(!reply.children[1].open);
 move(1);
 await assert.rejects(fetch(photo.src));await assert.rejects(fetch(clip.src));
 const newer=el("bodytext").children[1].children.at(-1);
 assert.notEqual(newer.src,photo.src);
 await input.onchange({target:input});
 await assert.rejects(fetch(newer.src));
 assert.equal(el("missingList").children.length,2);
 choose([image]);el("removeMedia").onclick();
 assert.equal(el("missingList").children.length,2);
 choose([video]);el("forget").onclick();
 assert.equal(el("mediaBox").hidden,true);
 assert.equal(el("missingList").children.length,0);
});
test("Uzak, belirsiz ve klasör dışı medya yolları yüklenmez",async()=>{
 const {el,sequences}=open();
 const rows=sequences[0].map(({day,page})=>'<h1>'+day+' Ocak 2022'+(page>1?' · '+page:'')+'</h1><article id="post">'+
  '<img src="media/a.jpg"><img src="alintilar/a.jpg"><img src="https://example.org/a.jpg">'+
  '<img src="media/%2e%2e%2fa.jpg"><img src="file:///a.jpg"><img src="media/b.svg"></article>');
 const input=el("bookfile");
 input.files=[{size:100,text:async()=>',pages='+JSON.stringify(["title",...rows])}];
 await input.onchange({target:input});
 el("mediaFiles").onchange({target:{files:[new File(["x"],"a.jpg",{type:"image/jpeg"})]}});
 assert.equal(el("missingList").children.length,2);
 assert.equal(el("bodytext").children.length,3);
 assert.equal(el("removeMedia").hidden,true);
});
test("Yerel cilt okunur, dosya işaretlemesi çalıştırılmaz ve hatalı dosya mevcut sayfayı korur",async()=>{
 const {el,sequences,current}=open();
 const rows=sequences[0].map(({day,page})=>'<h1>'+day+' Ocak 2022'+(page>1?' · '+page:'')+'</h1><article id="post"><p>'+day+' &amp; '+page+'<img src="x"></p></article>');
 const input=el("bookfile");
 async function choose(data){
   input.files=[{size:data.length,text:async()=>data}];
   await input.onchange({target:input});
 }
 await choose(',pages='+JSON.stringify(["title",...rows,"<h1>Notlar</h1>"])+';throw Error()');
 assert.equal(el("reader").hidden,false);
 assert.equal(el("bodytext").children[1].textContent,"29 & 1");
 el("nextText").onclick();
 assert.equal(current(),"0-29-2");
 await choose(",pages=[]");
 assert.equal(el("bodytext").children[1].textContent,"29 & 2");
 el("forget").onclick();
 assert.equal(el("bodytext").children.length,0);
 assert.equal(el("reader").hidden,true);
});
test("Cilt araması kapalı yanıta gider, başlığı iki kez saymaz ve özel metni kaydetmez",async()=>{
 const writes=[];
 const {el,sequences,current,nav}=open({setItem:(key,value)=>writes.push(value)});
 const rows=sequences[1].map(({day,page})=>'<h1>'+day+' Eylül 2026'+(page>1?' · '+page:'')+'</h1><article id="post"><p>Giriş</p>'+
  (day===2&&page===3?'<details><summary>+ İNSAN Sûresi</summary><p>İNSAN Sûresi’nde bir söz</p></details>':'')+'</article>');
 const input=el("bookfile"),find=el("find"),hits=el("hits");
 input.files=[{size:100,text:async()=>',pages='+JSON.stringify(["title",...rows])}];
 await input.onchange({target:input});
 find.value="insan suresinde";find.oninput();
 assert.equal(hits.children.length,1);
 nav[0].onclick();hits.children[0].onclick();
 assert.equal(current(),"1-2-3");
 const detail=el("bodytext").children.at(-1);
 assert.equal(detail.open,true);
 assert.equal(detail.children.at(-1).className,"match");
 el("returnHits").onclick();
 find.value="bulunmayan";find.oninput();assert.equal(hits.children.length,0);
 find.value="giris";find.oninput();assert.equal(hits.children.length,19);
 el("forget").onclick();
 assert.equal(find.value,"");assert.equal(hits.children.length,0);
 assert.equal(writes.some(row=>/insan|sûresi|giris/i.test(row)),false);
});
test("Ayet bölümü yorumdan ayrılır, yanıt açık gelir ve mühür yerel Arapça satırları gösterir",async()=>{
 const {el,sequences}=open();
 const key="76-1-4",label="İnsan sûresi · 1–4";
 const rows=sequences[1].map(({day,page})=>'<h1>'+day+' Eylül 2026'+(page>1?' · '+page:'')+'</h1><article id="post"><details><summary>Özet</summary><p>Önce<span class="verse-sky"><span class="verse-bar">'+label+'<button data-verse="'+key+'">Mühür</button></span>Meal</span>Sonra</p></details></article>');
 const input=el("bookfile");
 async function load(title){
   const data={[key]:[title,'<p class="verse-ar">أ</p><p class="verse-ar">ب</p>']};
   const file=',pages='+JSON.stringify(["title",...rows])+';<script>const verseData='+JSON.stringify(data)+';document.addEventListener';
   input.files=[{size:file.length,text:async()=>file}];
   await input.onchange({target:input});
   return el("bodytext").children.at(-1);
 }
 const reply=await load(label);
 assert.equal(reply.open,true);
 const [before,card,after]=reply.children[1].children;
 assert.equal(before.textContent,"Önce");assert.equal(after.textContent,"Sonra");
 assert.equal(card.className,"rose");assert.equal(card.children[1].textContent,"Meal");
 const seal=card.children[0].children[0],arabic=card.children[2];
 assert.equal(arabic.hidden,true);seal.onclick();
 assert.equal(arabic.hidden,false);assert.equal(arabic.textContent,"أ\nب");assert.equal(arabic.dir,"rtl");
 seal.onclick();assert.equal(arabic.hidden,true);
 const bad=await load("Eşleşmiyor");
 assert.equal(bad.children[1].children[1].children.length,2);
});
test("Hadis yalnız işaretlenen alanda laciverttir, geç yanıt açık ve devamı gizlidir",async()=>{
 const {el,sequences}=open();
 const rows=sequences[1].map(({day,page})=>'<h1>'+day+' Eylül 2026'+(page>1?' · '+page:'')+'</h1><article id="post">'+
   '<div class="main"><span class="label">10.00</span><p>Hadis hakkında yorum</p></div>'+
   '<div class="reply late"><span class="label">12.00</span><details><summary>Özet</summary><p>Önce '+
   '<span class="passage hadith" data-source="Örnek &amp; kaynak"><span>Deneme metni</span><img src="x"></span> Sonra</p></details></div>'+
   '<div class="reply"><span class="label">12.01</span><details><summary>Özet</summary><p>Diğer yanıt</p></details></div></article>');
 const input=el("bookfile");
 input.files=[{size:100,text:async()=>',pages='+JSON.stringify(["title",...rows])}];
 await input.onchange({target:input});
 const [,first,late,next]=el("bodytext").children;
 assert.equal(first.children[1].textContent,"Hadis hakkında yorum");
 assert.doesNotMatch(late.className,/hidden-text/);
 const detail=late.children[1];
 assert.equal(detail.open,true);
 const [before,card,after]=detail.children[1].children;
 assert.equal(before.textContent,"Önce");assert.equal(after.textContent,"Sonra");
 assert.equal(card.className,"night");
 assert.equal(card.children[0].textContent,"Hadis · Örnek & kaynak");
 assert.equal(card.children[1].textContent,"Deneme metni");
 assert.equal(card.children[1].children.length,0);
 assert.match(next.className,/hidden-text/);
 assert.equal(next.children[1].children[0].textContent,"+");
});
test("Tam paragraf hadisi ve aynı gönderideki ayet ile hadis ayrı kartlar olur",async()=>{
 const {el,sequences}=open();
 const rows=sequences[0].map(({day,page})=>'<h1>'+day+' Ocak 2022'+(page>1?' · '+page:'')+'</h1><article id="post">'+
  '<p class="hadith passage">Deneme metni</p><p><span class="passage verse">A</span>Yorum<mark class="passage hadith">B</mark></p></article>');
 const input=el("bookfile");
 input.files=[{size:100,text:async()=>',pages='+JSON.stringify(["title",...rows])}];
 await input.onchange({target:input});
 const [,whole,mixed]=el("bodytext").children;
 assert.equal(whole.children[0].className,"night");
 assert.equal(whole.children[0].children[0].textContent,"Hadis");
 const [verse,comment,hadith]=mixed.children;
 assert.equal(verse.className,"rose");assert.equal(comment.textContent,"Yorum");
 assert.equal(hadith.className,"night");
});
test("Dizide kesintiden sonraki yanıtlar gizlenir, tekrar ve geçmiş ayrı açılır",async()=>{
 const {el,sequences}=open();
 const row=(style,text,closed=true)=>'<div class="'+style+'"><span class="label">12.30</span>'+
   (closed?'<details><summary>'+text+'</summary><p>'+text+'</p></details>':'<p>'+text+'</p>')+'</div>';
 const rows=sequences[1].map(({day,page})=>'<h1>'+day+' Eylül 2026'+(page>1?' · '+page:'')+'</h1><article id="post">'+
  row('reply ','Eskiden')+row('late ','Şimdi',false)+row('reply ','Devam')+row('reply late ','Gizli')+
  row('reply ','Devamı gizli')+row('reply expanded-rt ','Açık',false)+row('reply late expanded-rt green-rt ','Tekrar')+'</article>');
 const input=el("bookfile");
 input.files=[{size:100,text:async()=>',pages='+JSON.stringify(["title",...rows])}];
 await input.onchange({target:input});
 const body=el("bodytext");
 const [,past,now,next,late,following,expanded,repeated]=body.children;
 assert.equal(past.className,"past");assert.ok(!past.open);
 assert.match(now.className,/later/);
 assert.equal(next.children[1].children[0].textContent,"Devam");
 for(const entry of [late,following]){
  assert.match(entry.className,/hidden-text/);
  assert.equal(entry.children[1].children[0].textContent,"+");
 }
 assert.equal(expanded.children[1].textContent,"Açık");
 assert.match(repeated.className,/repeat/);
 assert.equal(repeated.children[1].children[0].textContent,"+ Tekrar");
 el("find").value="Eskiden";el("find").oninput();el("hits").children[0].onclick();
 assert.equal(body.children[1].open,true);
 assert.equal(body.children[1].children[1].children[1].open,true);
});
test("Tekrarlanan notun tek numarası vardır ve bağlantısı kendi günündeki yanıtı açar",async()=>{
 const {el,sequences,current}=open();
 const label="2 Eylül 2026 · 22.57 · Atıf";
 const note='<div class="reply atif"><span class="label">'+label+'</span><details><summary>Yanıt</summary><p>Metin</p></details><details class="inline-note"><summary>Atıf</summary><p class="memo">Not metni</p></details></div>';
 const rows=sequences[1].map(({day,page})=>'<h1>'+day+' Eylül 2026'+(page>1?' · '+page:'')+'</h1><article id="post"><div class=""><span class="label">12.00</span><p>Başlık</p></div>'+(day<=2&&page===1?note:"")+'</article>');
 const appendix='<h1>Notlar</h1><ol><li><b>'+label+'</b><p>Not metni</p></li></ol>';
 const file=el("bookfile");
 file.files=[{size:100,text:async()=>',pages='+JSON.stringify(["title",...rows,appendix])}];
 await file.onchange({target:file});
 const notes=el("noteList");
 assert.equal(notes.children.length,1);
 el("back").onclick();
 assert.equal(current(),"1-1-2");
 notes.children[0].children[2].onclick();
 assert.equal(current(),"1-2-1");
 const [,reply,memo]=el("bodytext").children.at(-1).children;
 assert.equal(reply.open,true);assert.equal(memo.open,true);
 assert.equal(memo.children[0].textContent,"[1] Atıf");
 assert.equal(memo.children[1].className,"match");
 el("forget").onclick();
 assert.equal(notes.children.length,0);assert.equal(el("notes").hidden,true);
});
test("64 sayfa bağlantısı doğru cilt, gün ve sayfayı açar",()=>{
 const reader=open(),links=new Set();
 reader.sequences.forEach((list,i)=>{
  reader.nav[i].onclick();
  for(let j=0;j<list.length;j++)reader.move(-1);
  for(const p of list){
   const hash=reader.fragment();links.add(hash);
   const next=open();
   assert.equal(next.follow(hash),true);
   assert.equal(next.current(),[i,p.day,p.page].join("-"));
   reader.move(1);
  }
 });
 assert.equal(links.size,64);
 for(const bad of ["#2022-01-07-s1","#2022-01-29-s4","#2026-09-02-s0","#2023-01-01-s1","#2022-01-29-s2?x"])assert.equal(reader.follow(bad),false);
});
test("Bağlantı yer iminden önceliklidir ve kopyaya özel sorgu eklenmez",async()=>{
 const pathname="/tr/books/tur/ibrahim-milleti-suhuflari";
 const location={protocol:"https:",origin:"https://example.org",pathname,hash:"#2022-01-29-s2",search:"?demo=1"};
 let copied;
 const parent={location,history:{replaceState(s,t,url){location.hash=url.slice(url.indexOf("#"))}},
   addEventListener(k,fn){this[k]=fn},removeEventListener(){}};
 const w={parent,addEventListener(){}};
 const reader=open({getItem:()=>JSON.stringify({volume:1,positions:[null,{day:2,page:3}]})},w,{clipboard:{writeText:url=>{copied=url}}});
 assert.equal(reader.current(),"0-29-2");
 reader.move(1);
 assert.equal(location.hash,"#2022-01-29-s3");
 await reader.el("copy").onclick();
 assert.equal(copied,location.origin+pathname+"#2022-01-29-s3");
 location.hash="#2026-09-02-s2";parent.hashchange();
 assert.equal(reader.current(),"1-2-2");
});
test("Tek tarayıcıdaki hesap değişimi sayfa adresini yeni okura taşımaz",async()=>{
 const legacy="kevser:suhuf:takvim:v1";
 const saved=new Map([[legacy,JSON.stringify({volume:0,positions:[{day:29,page:3}]})]]);
 const storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)};
 const pathname="/tr/books/tur/ibrahim-milleti-suhuflari";
 const location={protocol:"https:",origin:"https://example.org",pathname,hash:"",search:""};
 const history={state:{nextKey:123},replaceState(state,t,url){this.state=state;location.hash=url.slice(url.indexOf("#"))}};
 const parent={location,history,addEventListener(){},removeEventListener(){}};
 let copied;
 function login(member){
   const source=renderSuhuf(html,member);
   if(member)assert.ok(!source.includes(member));
   return open(storage,{parent,addEventListener(){}},{clipboard:{writeText:url=>{copied=url}}},source);
 }
 const a=login("first_member");
 assert.equal(a.current(),"0-29-1");
 a.move(1);a.nav[1].onclick();a.move(1);a.move(1);
 await a.el("copy").onclick();
 assert.equal(copied,"https://example.org"+pathname+"#2026-09-02-s3");
 const b=login("second_member");
 assert.equal(b.current(),"0-29-1");
 b.move(1);b.move(1);
 const guest=login(null);
 assert.equal(guest.current(),"0-29-1");
 guest.move(-1);
 const back=login("first_member");
 assert.equal(back.current(),"1-2-3");
 back.nav[0].onclick();assert.equal(back.current(),"0-29-2");
 assert.equal(login("second_member").current(),"0-29-3");
 assert.equal(history.state.nextKey,123);
 history.state=null;location.hash=new URL(copied).hash;
 assert.equal(login("second_member").current(),"1-2-3");
 assert.equal(saved.size,4);
 assert.equal(JSON.parse(saved.get(legacy)).positions[0].page,3);
});
test("Konum saklanamazsa okuma ve sayfa geçişi açık kalır",()=>{
 const a=open({},undefined,{},renderSuhuf(html,null));
 a.move(1);
 assert.equal(a.current(),"0-29-2");
 assert.match(a.el("saveInfo").textContent,/kaydedilemedi/);
});
test("29 Ocak'ta sayfa sırası ve dokunmatik geri dönüş",()=>{
  const {el,current}=open();
  for(const expected of ["0-29-2","0-29-3","0-30-1"]){
    el("next").onclick();assert.equal(current(),expected);
  }
  el("pages").touchstart({touches:[{clientX:10,clientY:12}]});
  el("pages").touchend({changedTouches:[{clientX:90,clientY:16}]});
  assert.equal(current(),"0-29-3");
});
test("Her ciltte son seçim korunur",()=>{
  let saved=null;
  const storage={setItem:(_,s)=>{saved=s},getItem:()=>saved};
  const a=open(storage);a.move(1);a.nav[1].onclick();a.move(1);
  const b=open(storage);assert.equal(b.current(),"1-2-2");
  b.nav[0].onclick();assert.equal(b.current(),"0-29-2");
});
test("64 sayfa boş günleri atlayarak iki yönde gezilir, web kopyasında yerel adres yoktur",()=>{
  const {sequences,move,current,nav,localBooks}=open();
  assert.equal(localBooks,null);assert.equal(sequences.flat().length,64);
  sequences.forEach((list,i)=>{
    nav[i].onclick();
    for(let j=0;j<list.length;j++)move(-1);
    for(const p of list){assert.equal(current(),[i,p.day,p.page].join("-"));move(1)}
    for(const p of [...list].reverse()){assert.equal(current(),[i,p.day,p.page].join("-"));move(-1)}
  });
});
