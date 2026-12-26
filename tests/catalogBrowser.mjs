// No account, credentials, network services or real catalogue records required.
import {createServer} from "node:http";
import {readFileSync,mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import assert from "node:assert/strict";

const moduleFile=readFileSync("app/lib/catalogDraft.mjs");
const trial=readFileSync("app/lib/classicTrial.mjs");
const library=readFileSync("app/lib/popularLibrary.mjs");
const page=`<!doctype html><meta charset="utf-8"><body><output></output>
<script async src="/hold"></script><script type="module">
import {editionSearchPage,draftShelfPage,protectCatalogDraft,catalogBackup,restoreCatalogBackup,catalogDraft,draftKey,savedCatalogIds,watchCatalog,draftChanged,savedCard,previewShelf} from "/draft";
import {watchClassicShelf,classicOffer,shelfPrices} from "/trial";
function check(value,message){if(!value)throw Error(message)}
async function conflict(operation){
 try{await operation}catch(err){if(err.message==="draft-conflict")return;throw err}
 throw Error("Stale write was accepted")
}
const member="test-admin", row={id:"246-en",language:"en",source_kind:"private",is_original:false};
const read=()=>catalogDraft(member,row);
const save=(price,file,version)=>catalogDraft(member,row,{price,file},version);
try{
 let offer=null;
 const sample={id:"test-en",price_kurus:0,source_kind:"catalog"};
 let available=[sample],queries=0;
 const stopShelf=watchClassicShelf(window,async signal=>{
   queries++;
   const prices=shelfPrices([],available);
   await Promise.resolve();
   if(!signal.aborted)offer=classicOffer(sample,{trial:true,statuses:{},prices},String);
 },()=>{offer=null});
 await new Promise(resolve=>setTimeout(resolve,0));
 check(offer?.download,"initial free copy");
 available=[{...sample,price_kurus:100}];
 window.dispatchEvent(new Event("focus"));
 check(offer===null,"old offer during refresh");
 const waiting=classicOffer(sample,{loading:true,statuses:{}},String);
 check(!waiting.download&&!waiting.readable,"links while checking price");
 await new Promise(resolve=>setTimeout(resolve,0));
 check(offer?.changed&&!offer.download&&!offer.readable,"new price after focus");
 window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:true}));
 available=[];
 window.dispatchEvent(new PageTransitionEvent("pageshow",{persisted:true}));
 await new Promise(resolve=>setTimeout(resolve,0));
 check(offer?.changed&&!offer.download&&!offer.readable,"missing edition after restore");
 stopShelf();
 const count=queries;
 window.dispatchEvent(new Event("focus"));
 check(queries===count,"closed shelf");
 let restored=0;
 const unsubscribe=watchCatalog(()=>restored++);
 window.dispatchEvent(new PageTransitionEvent("pageshow",{persisted:false}));
 check(restored===0,"normal navigation");
 window.dispatchEvent(new PageTransitionEvent("pageshow",{persisted:true}));
 check(restored===1,"cached page");
 unsubscribe();
 window.dispatchEvent(new PageTransitionEvent("pageshow",{persisted:true}));
 check(restored===1,"closed session");
 const canvas=document.createElement("canvas");
 canvas.width=48;canvas.height=72;
 const ctx=canvas.getContext("2d");ctx.fillStyle="#e6c371";ctx.fillRect(0,0,48,72);
 const file=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
 const portable=catalogBackup(row,{file,price:950});
 const opened=await restoreCatalogBackup(row,new File([portable],"test.kevserkapak"));
 const portableImage=await createImageBitmap(opened.file);
 check(portableImage.width===48&&portableImage.height===72&&opened.price===950,"portable cover");
 portableImage.close();
 const art=URL.createObjectURL(opened.file);
 const image=new Image();
 try{
   image.src=art;await image.decode();
   check(image.naturalWidth===48&&image.naturalHeight===72,"preview backup before applying");
 }finally{URL.revokeObjectURL(art)}
 const free=await restoreCatalogBackup(row,catalogBackup(row,{price:0,file:null}));
 check(free.price===0&&free.file===null,"free price with catalog cover");
 check(!(await read()),"backup did not save automatically");
 let stop;
 const changed=new Promise(resolve=>{stop=watchCatalog(resolve)});
 const first=await save(950,file);
 await changed;
 stop();
 check(await draftChanged(member,row,null),"new remote draft");
 check(!await draftChanged(member,row,first.version),"no stale warning for own version");
 check(!await draftChanged("other",row,null),"no stale warning for another member");
 const choices=[row,{...row,id:"246-en-b"}];
 const ids=await savedCatalogIds(member,choices);
 check(ids.size===1&&ids.has(row.id),"saved edition list");
 check(!(await savedCatalogIds("other",choices)).size,"private index");
 check(!(await savedCatalogIds(member,[{...row,sample:true}])).size,"separate sample index");
 const card=await savedCard(member,row);
 check(card.price===950&&card.file.size===file.size,"draft preview");
 check(!await savedCard("other",row),"no card in other session");
 const original={...row,work_id:246,price_kurus:0};
 const shelf=previewShelf([original],original,{price:card.price,url:"blob:example"});
 check(shelf[0].price===950&&original.price_kurus===0,"only preview price");
 check(previewShelf([original],original,null)[0].url===null,"original cover");
 const extra=Array.from({length:9},(_,n)=>({...row,id:"demo-"+n,title:"Deneme "+n,author:"Örnek",sample:n===8}));
 for(const [n,edition] of extra.entries())await catalogDraft(member,edition,{price:100+n,file:n===8?file:null});
 const index=await savedCatalogIds(member,extra);
 const last=draftShelfPage(extra,index,"all",1,"örnek",{});
 check(last.pages===2&&last.rows.length===1&&last.rows[0].sample,"last saved page");
 const popular=await savedCard(member,last.rows[0]);
 check(popular.price===108&&popular.file.size===file.size,"sample cover and price");
 check(draftShelfPage(extra,index,"classic",0).total===8,"classic filter");
 check(editionSearchPage(extra,"deneme",{},1).rows[2].id==="demo-8","second search page");
 check(!(await savedCatalogIds("other",extra)).size,"no cross-account results");
 const copy=await read();
 const bitmap=await createImageBitmap(copy.file);
 check(bitmap.width===48&&bitmap.height===72&&copy.price===950&&copy.version===first.version,"restore");
 bitmap.close();
 check(!await catalogDraft("other",row),"member isolation");
 check(!await catalogDraft(member,{...row,id:"246-fa"}),"edition isolation");
 check(!await catalogDraft(member,{...row,sample:true}),"sample isolation");
 await conflict(save(99,null));
 const results=await Promise.allSettled([save(1200,file,first.version),save(1500,file,copy.version)]);
 check(results.filter(r=>r.status==="fulfilled").length===1,"concurrent save");
 check(results.some(r=>r.reason?.message==="draft-conflict"),"race not reported");
 const latest=await read();
 const leaving=()=>window.dispatchEvent(new Event("beforeunload",{cancelable:true}));
 protectCatalogDraft(window,false);
 check(leaving(),"clean form blocked");
 const removeGuard=protectCatalogDraft(window,true);
 check(!leaving(),"dirty form not protected");
 const loser=latest.price===1200?1500:1200;
 const recovered=await restoreCatalogBackup(row,catalogBackup(row,{price:loser,file}));
 check(recovered.price===loser&&(await read()).price===latest.price,"conflict backup");
 removeGuard();check(leaving(),"lingering draft guard");
 check(await draftChanged(member,row,first.version),"changed in another tab");
 await conflict(catalogDraft(member,row,null,first.version));
 check((await read()).version===latest.version,"stale deletion");
 await catalogDraft(member,row,null,latest.version);
 check(!await read(),"deletion");
 check(await draftChanged(member,row,latest.version),"removed in another tab");
 check(!(await savedCatalogIds(member,choices)).size,"remove deleted edition from index");
 await conflict(save(0,null,latest.version));
 const db=await new Promise((resolve,reject)=>{
   const open=indexedDB.open("kevser-catalog-preview",1);
   open.onsuccess=()=>resolve(open.result);
   open.onerror=()=>reject(open.error);
 });
 const tx=db.transaction("drafts","readwrite");
 tx.objectStore("drafts").put({price:250,file},draftKey(member,row));
 await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=reject});
 db.close();
 const legacy=await read();
 check(legacy.version==="legacy"&&legacy.price===250,"legacy draft");
 const upgraded=await save(500,file,legacy.version);
 check(upgraded.version!=="legacy","upgrade");
 document.querySelector("output").textContent="PASS"
}catch(err){document.querySelector("output").textContent=err.message}
finally{await fetch("/finish")}
</script>`;
let release;
const server=createServer(({url},res)=>{
 if(url==="/trial"){res.setHeader("Content-Type","text/javascript");res.end(trial);return}
 if(url==="/hold"){release=()=>res.end("");return}
 if(url==="/finish")release?.();
 res.setHeader("Content-Type",url==="/draft"||url==="/popularLibrary.mjs"?"text/javascript":"text/html;charset=utf-8");
 res.end(url==="/"?page:url==="/draft"?moduleFile:url==="/popularLibrary.mjs"?library:"");
});
server.listen(0,"127.0.0.1");
await new Promise(r=>server.once("listening",r));
try{
 const {stdout}=await promisify(execFile)(process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",
 ["--headless","--disable-background-networking","--no-first-run","--disable-extensions","--disable-gpu","--user-data-dir="+mkdtempSync(join(tmpdir(),"kevser-catalog-")),"--dump-dom","http://127.0.0.1:"+server.address().port],{timeout:24000,windowsHide:true});
 assert.equal(stdout.match(/<output>(.*?)<\/output>/s)?.[1],"PASS");
 console.log("PASS · cover, price, isolation, simultaneous saves, stale deletion and legacy draft");
}finally{server.close();server.closeAllConnections()}
