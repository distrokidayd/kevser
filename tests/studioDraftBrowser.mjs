// No account, credentials, network services or real catalogue records required.
import {createServer} from "node:http";
import {readFileSync,mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import assert from "node:assert/strict";

const moduleFile=readFileSync("app/lib/studioDrafts.mjs");
const jszip=readFileSync(process.argv[2]||"node_modules/jszip/dist/jszip.min.js");
const epub=readFileSync("app/lib/studioEpub.js","utf8").replace('import JSZip from "jszip";','const JSZip=window.JSZip;');
const page=`<!doctype html><meta charset="utf-8"><body><output></output>
<script src="/zip"></script><script async src="/hold"></script><script type="module">
import {priorStudioDraft,studioSnapshot,localStudioEdition,latestLocalDraft,exportStudioDraft,latestStudioDraft,studioIndex,saveStudioDraft,readStudioDraft,deleteStudioDraft} from "/draft";
import {openEpub} from "/epub";
function check(value,message){if(!value)throw Error(message)}
const owner="publisher",edition="246-en";
const source=new File(["original"],"246.epub",{type:"application/epub+zip"});
const save=(title,work=edition)=>saveStudioDraft(owner,{edition:work,title,filename:source.name,chapter:3,page:2},
 new Blob([source,"-",title],{type:source.type}));
try{
 const first=await save("one");
 await new Promise(resolve=>setTimeout(resolve,15));
 const second=await save("two");
 const other=await save("three","246-fa");
 const record={id:246,language:"en"};
 check((await latestStudioDraft(owner,record)).version===second.version,"latest edit");
 check((await latestStudioDraft(owner,{...record,language:"fa"})).version===other.version,"matching language");
 check(!await latestStudioDraft("other",record)&&!await latestStudioDraft(null,record),"private choice");
 check(!await latestStudioDraft(owner,{...record,id:247}),"different book");
 check((await studioIndex(owner)).length===3,"version history");
 check((await studioIndex("other")).length===0,"private index");
 const restored=await readStudioDraft(owner,first);
 check(restored.meta.chapter===3&&restored.meta.page===2,"position");
 check(await restored.file.text()==="original-one","restore bytes");
 check(await source.text()==="original","source unchanged");
 for(const [member,row] of [["other",first],[owner,{...first,edition:"246-fa"}]]){
   let denied=false;
   try{await readStudioDraft(member,row)}catch{denied=true}
   check(denied,"scope");
 }
 await deleteStudioDraft(owner,first);
 check((await studioIndex(owner)).length===2,"delete one version");
 check(await (await readStudioDraft(owner,second)).file.text()==="original-two","other version");
 check(await (await readStudioDraft(owner,other)).file.text()==="original-three","other edition");
 const extra=await save("parallel","246-en-b");
 check((await latestStudioDraft(owner,{...record,editionId:"246-en-b"})).version===extra.version,"parallel edition");
 check((await latestStudioDraft(owner,record)).version===second.version,"default edition unchanged");
 const localId=await localStudioEdition(source);
 const now=Date.now;
 try{
   Date.now=()=>100;
   const same=await save("same time");
   const next=await save("later");
   check(next.sequence>same.sequence&&same.time===next.time,"same timestamp");
   check((await latestStudioDraft(owner,record)).version===next.version,"newest save after clock change");
   const [left,right]=await Promise.all([save("left"),save("right")]);
   check(left.sequence!==right.sequence,"parallel saves");
   const latest=left.sequence>right.sequence?left:right;
   check((await latestStudioDraft(owner,record)).version===latest.version,"transaction order");
   for(const row of [left,right,next,same])await deleteStudioDraft(owner,row);
   check((await latestStudioDraft(owner,record)).version===second.version,"restore previous version");
 }finally{Date.now=now}
 const localSave=await save("local version",localId);
 const renamed=await localStudioEdition(new File([source],"renamed.epub"));
 check((await latestLocalDraft(owner,renamed)).version===localSave.version,"same original renamed");
 check(!await latestLocalDraft("other",renamed),"local owner isolation");
 const different=await localStudioEdition(new File(["different"],source.name));
 check(!await latestLocalDraft(owner,different),"different bytes same filename");
 const zip=new JSZip();
 zip.file("mimetype",source.type);
 zip.file("META-INF/container.xml",'<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="OPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
 zip.file("OPS/package.opf",'<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">urn:test:kevser</dc:identifier><dc:title>Deneme</dc:title><dc:language>tr</dc:language><meta property="dcterms:modified">2026-01-01T00:00:00Z</meta></metadata><manifest><item id="nav" properties="nav" href="nav.xhtml" media-type="application/xhtml+xml"/><item id="a" href="a.xhtml" media-type="application/xhtml+xml"/><item id="b" href="b.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="a"/><itemref idref="b"/></spine></package>');
 const html=body=>'<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Deneme</title></head><body>'+body+'</body></html>';
 zip.file("OPS/nav.xhtml",html('<nav epub:type="landmarks"><a href="a.xhtml">Başlangıç</a></nav><nav epub:type="toc"><ol><li><a href="a.xhtml">Giriş</a></li><li><a href="a.xhtml#%C3%A7i%C3%A7ek">Çiçek</a></li><li><a href="a.xhtml#son">Son söz</a></li><li><a href="a.xhtml#%XX">Geçersiz</a></li><li><a href="a.xhtml#missing">Eksik</a></li><li><a href="b.xhtml">Son</a></li></ol></nav>'));
 zip.file("OPS/a.xhtml",html('<p>Bir <em>gül</em></p>'+'<p>Metin</p>'.repeat(23)+'<section id="çiçek"><h2>Çiçek</h2></section><a id="son"/><p>Son söz</p>'));
 const untouched=html("<p>Son bölüm</p>");
 zip.file("OPS/b.xhtml",untouched);
 const pkg=await zip.file("OPS/package.opf").async("string");
 const image="iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
 zip.file("OPS/art/front cover.png",image,{base64:true});
 const withCover=pkg.replace("<manifest>",'<manifest><item id="front" properties="cover-image" href="art/front%20cover.png" media-type="image/png"/>');
 async function testCover(xml){
   zip.file("OPS/package.opf",xml);
   return (await openEpub(await zip.generateAsync({type:"blob"}))).cover();
 }
 check(!await testCover(pkg),"no cover");
 check(!await testCover(withCover.replace("art/front","https://example.invalid/front")),"remote cover");
 check(!await testCover(withCover.replace("image/png","image/svg+xml")),"unsupported cover");
 check(!await testCover(withCover.replace("art/front","art/missing")),"missing cover");
 const legacy=withCover.replace(' properties="cover-image"','').replace('</metadata>','<meta name="cover" content="front"/></metadata>');
 check((await testCover(legacy)).type==="image/png","legacy cover");
 const picture=await testCover(withCover);
 check(picture.size===atob(image).length,"cover size");
 const bitmap=await createImageBitmap(picture);
 check(bitmap.width===1,"decode cover");bitmap.close();
 const fallback=withCover.replace('href="nav.xhtml"','href="missing.xhtml"');
 zip.file("OPS/package.opf",fallback);
 const noNav=await openEpub(await zip.generateAsync({type:"blob"}));
 check(noNav.tocWarning&&noNav.chapters[0].label==="Bölüm 1"&&(await noNav.chapter(1)).length===1,"spine fallback");
 zip.file("OPS/package.opf",fallback.replace('<spine>','<spine toc="legacy">').replace('</manifest>','<item id="legacy" href="toc.ncx" media-type="application/x-dtbncx+xml"/></manifest>'));
 zip.file("OPS/toc.ncx",'<ncx><navMap><navPoint><navLabel><text>Eski giriş</text></navLabel><content src="a.xhtml"/><navPoint><navLabel><text>Alt bölüm</text></navLabel><content src="a.xhtml#son"/></navPoint></navPoint><navPoint><content src="b.xhtml"/></navPoint></navMap></ncx>');
 const ncx=await openEpub(await zip.generateAsync({type:"blob"}));
 check(ncx.tocWarning&&ncx.chapters[0].label==="Eski giriş"&&(await ncx.chapter(0))[25].links[0]==="Alt bölüm","legacy nested links");
 zip.remove("OPS/toc.ncx");
 zip.file("OPS/package.opf",withCover);
 const original=new File([await zip.generateAsync({type:"blob"})],"deneme.epub",{type:source.type});
 const book=await openEpub(original),part=(await book.chapter(0))[0].parts[1];
 check(!book.tocWarning&&book.chapters[0].label==="Giriş"&&part.value==="gül","contents");
 const blocks=await book.chapter(0);
 check(blocks[24].links[0]==="Çiçek"&&blocks[25].links[0]==="Son söz"&&blocks.flatMap(b=>b.links||[]).length===2,"nested targets");
 for(const [name,value,label] of [["Deneme","gül"+String.fromCharCode(1),"Giriş"],["A"+String.fromCharCode(11)+"B","gül","Kitap adı"]]){
   part.set(value);
   let blocked=false;
   try{await book.output(name)}catch(err){blocked=err.message.includes(label)}
   check(blocked,"invalid XML "+label);
 }
 const title="Gül & Bülbül",edited="gül & <bülbül> 🌹";
 part.set(edited);
 const row=await saveStudioDraft(owner,{edition,title,filename:original.name,chapter:0,page:1},await book.output(title));
 const click=HTMLAnchorElement.prototype.click;
 const links=[];
 HTMLAnchorElement.prototype.click=function(){links.push({url:this.href,name:this.download})};
 try{
   for(const [who,item] of [["other",row],[owner,first],[owner,{...row,edition:"246-fa"}]]){
     let denied=false;
     try{await exportStudioDraft(who,item,()=>true)}catch(error){denied=error.message.includes("silinmiş")}
     check(denied,"missing or inaccessible version");
   }
   check(!await exportStudioDraft(owner,row,()=>false),"abandoned download");
   check(links.length===0,"no unintended downloads");
   await exportStudioDraft(owner,{...row,filename:"wrong.epub"},()=>true);
   check(links.length===1&&links[0].name==="deneme-246-en-surum-"+row.version.slice(0,8)+".epub","edition and stored version name");
   const exported=await (await fetch(links[0].url)).blob();
   const saved=await readStudioDraft(owner,row);
   const bytes=new Uint8Array(await saved.file.arrayBuffer());
   const received=new Uint8Array(await exported.arrayBuffer());
   check(saved.meta.edition===edition&&bytes.length===received.length&&bytes.every((v,i)=>v===received[i]),"exact edition bytes");
 }finally{HTMLAnchorElement.prototype.click=click}
 const copy=await openEpub((await readStudioDraft(owner,row)).file);
 check(copy.title===title&&(await copy.chapter(0))[0].parts[1].value===edited,"draft reopen");
 const url=URL.createObjectURL(await copy.output(title));
 const download=await (await fetch(url)).arrayBuffer();
 URL.revokeObjectURL(url);
 check(new DataView(download).getUint16(8,true)===0&&new TextDecoder().decode(download.slice(30,58))==="mimetype"+source.type,"first stored entry");
 const result=await JSZip.loadAsync(download);
 check(await result.file("OPS/art/front cover.png").async("base64")===image,"original cover bytes");
 check((await (await openEpub(download)).cover()).size===picture.size,"reopened cover");
 check(await result.file("OPS/b.xhtml").async("string")===untouched,"unchanged chapter");
 check((await result.file("OPS/a.xhtml").async("string")).includes("<em>gül &amp; &lt;bülbül"),"markup");
 const before=await openEpub(original);
 check((await copy.chapter(0))[24].links[0]==="Çiçek","saved links");
 check(before.title==="Deneme"&&(await before.chapter(0))[0].parts[1].value==="gül","original book");
 const earlierCopy=await save("intact","246-en-test");
 const swapped=await save("abc","246-en-test");
 const legacyRow=await save("old","246-en-old");
 const {contentId,...legacyMeta}=legacyRow;
 check(/^file-[a-f0-9]{64}$/.test(contentId),"content ID");
 const missing=await save("missing");
 const mismatch=await save("wrong-edition");
 const db=await new Promise((ok,no)=>{
   const req=indexedDB.open("kevser-studio-epub",1);
   req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);
 });
 await new Promise((ok,no)=>{
   const tx=db.transaction(["books","index"],"readwrite");
   const replacement=new Blob([source,"-xyz"],{type:source.type});
   check(replacement.size===swapped.size,"equal size");
   tx.objectStore("books").put(replacement,[owner,swapped.edition,swapped.version]);
   tx.objectStore("index").put(legacyMeta,[owner,legacyRow.edition,legacyRow.version]);
   tx.objectStore("books").delete([owner,edition,missing.version]);
   tx.objectStore("index").put({...mismatch,edition:"246-fa"},[owner,edition,mismatch.version]);
   tx.oncomplete=ok;tx.onabort=()=>no(tx.error);
 });
 db.close();
 check((await readStudioDraft(owner,legacyRow)).meta.version===legacyRow.version,"legacyRow draft");
 for(const attempt of [()=>readStudioDraft(owner,swapped),()=>exportStudioDraft(owner,swapped,()=>false)]){
   let refused=false;
   try{await attempt()}catch(err){refused=err.message.includes("eşleşmiyor")}
   check(refused,"same-size replacement rejected");
 }
 const previous=await priorStudioDraft(owner,swapped);
 check(previous.version===earlierCopy.version,"same edition recovery");
 check((await readStudioDraft(owner,previous)).meta.title==="intact","prior draft readable");
 check(!await priorStudioDraft("different",swapped),"different account");
 check(!await priorStudioDraft(owner,previous),"no other edition");
 check(!await priorStudioDraft(owner,legacy),"no unrelated fallback");
 const snapshot=await studioSnapshot(owner);
 check(snapshot.skipped===2&&snapshot.rows.every(r=>r.version!==missing.version&&r.version!==mismatch.version),"skip broken records");
 check((await latestStudioDraft(owner,record)).version===row.version,"restore previous intact version");
 let wrong=false;
 try{await readStudioDraft(owner,mismatch)}catch{wrong=true}
 check(wrong,"edition mismatch");
 document.querySelector("output").textContent="PASS"
}catch(err){document.querySelector("output").textContent=err.message}
finally{await fetch("/finish")}
</script>`;
let release;
const server=createServer(({url},res)=>{
 if(url==="/zip"||url==="/epub"){res.setHeader("Content-Type","text/javascript;charset=utf-8");res.end(url==="/zip"?jszip:epub);return}
 if(url==="/hold"){release=()=>res.end("");return}
 if(url==="/finish")release?.();
 res.setHeader("Content-Type",url==="/draft"?"text/javascript":"text/html;charset=utf-8");
 res.end(url==="/"?page:url==="/draft"?moduleFile:"");
});
server.listen(0,"127.0.0.1");
await new Promise(r=>server.once("listening",r));
try{
 const {stdout}=await promisify(execFile)(process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",
 ["--headless","--disable-background-networking","--no-first-run","--disable-extensions","--disable-gpu","--user-data-dir="+mkdtempSync(join(tmpdir(),"kevser-studio-")),"--dump-dom","http://127.0.0.1:"+server.address().port],{timeout:24000,windowsHide:true});
 assert.equal(stdout.match(/<output>(.*?)<\/output>/s)?.[1],"PASS");
 console.log("PASS · EPUB editing, XML validation, export, snapshot bytes, position, member, edition, versions and deletion");
}finally{server.close();server.closeAllConnections()}
