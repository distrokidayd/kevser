import {popularEdition} from "./popularLibrary.mjs";
export function adminEditionLabel(row,names){
 const kind=row.sample?"Örnek":(row.is_original??row.original)?"Özgün":"Çeviri";
 return [row.id,row.title,names[row.language]||row.language,kind,row.author].join(" · ");
}
export function catalogRows(editions,books,samples){
 const rows=[];
 for(const e of editions){
   const book=books.find(b=>b.id===e.work_id);
   if(!book)continue;
   rows.push({...e,title:book.title,author:book.author,
     index:({"1497":4,"246":1,"1000":0,"16949":2})[book.id]??books.indexOf(book)});
 }
 samples.forEach((row,index)=>rows.push({
   ...popularEdition(row,samples),title:row[0],author:row[1],price_kurus:row[3]*100,sample:true,index
 }));
 return rows.sort((a,b)=>a.title.localeCompare(b.title,"tr")||Number(!!b.is_original)-Number(!!a.is_original)||a.id.localeCompare(b.id,"tr",{numeric:true}));
}
export function editablePrice(row){
 return !!row.sample||(!row.is_original&&row.source_kind==="private");
}
export function amount(row,input){
 const s=String(input).trim();
 if(!/^\d{1,8}([.,]\d{1,2})?$/.test(s))return null;
 const [lira,fraction=""]=s.split(/[.,]/);
 const value=Number(lira)*100+Number(fraction.padEnd(2,"0"));
 if(value>2147483647||(!editablePrice(row)&&value!==0))return null;
 return value;
}
export function draftKey(member,row){
 if(!member||!row.id)throw Error("Baskı ve üye gerekli.");
 return JSON.stringify([member,row.sample?"sample":"classic",row.id]);
}
export function checkDraft(row,draft){
 if(!Number.isSafeInteger(draft?.price)||draft.price<0||draft.price>2147483647||
   (!editablePrice(row)&&draft.price!==0))throw Error("Geçersiz fiyat.");
 const file=draft.file;
 if(file!==null&&(!(file instanceof Blob)||!file.size||!["image/jpeg","image/png","image/webp"].includes(file.type)))
   throw Error("Kapak için JPEG, PNG veya WebP seçin.");
 return {price:draft.price,file};
}
function openCatalog(){
 return new Promise((resolve,reject)=>{
   const open=indexedDB.open("kevser-catalog-preview",1);
   open.onupgradeneeded=()=>open.result.createObjectStore("drafts");
   open.onsuccess=()=>resolve(open.result);
   open.onerror=()=>reject(open.error);
 });
}

export async function savedCatalogIds(member,rows){
 if(!member||!rows.length)return new Set();
 const db=await openCatalog();
 try{
   const prefix="["+JSON.stringify(member)+",";
   const keys=await new Promise((resolve,reject)=>{
     const tx=db.transaction("drafts","readonly");
     const req=tx.objectStore("drafts").getAllKeys(IDBKeyRange.bound(prefix,prefix+"\uffff"));
     tx.oncomplete=()=>resolve(new Set(req.result));
     tx.onabort=()=>reject(tx.error||Error("storage"));
   });
   return new Set(rows.filter(row=>keys.has(draftKey(member,row))).map(row=>row.id));
 }finally{db.close()}
}

export async function catalogDraft(member,row,value,expected=null){
 const key=draftKey(member,row);
 const checked=value==null?value:checkDraft(row,value);
 const db=await openCatalog();
 try{
   const result=await new Promise((resolve,reject)=>{
     const tx=db.transaction("drafts",value===undefined?"readonly":"readwrite");
     const store=tx.objectStore("drafts");
     // Compare and update under the same IndexedDB write lock.
     const req=store.get(key);
     let next,conflict=false;
     req.onsuccess=()=>{
       const previous=req.result;
       const version=previous?(previous.version??"legacy"):null;
       if(value===undefined){
         next=previous?{...previous,version}:undefined;
         return;
       }
       if(version!==expected){conflict=true;return}
       if(value===null){store.delete(key);return}
       next={...checked,version:crypto.randomUUID()};
       store.put(next,key);
     };
     tx.oncomplete=()=>conflict?reject(new Error("draft-conflict")):resolve(next);
     tx.onabort=()=>reject(tx.error||Error("storage"));
   });
   if(value!==undefined)announceDraftChange();
   return result?{...checkDraft(row,result),version:result.version}:undefined;
 }finally{db.close()}
}

// Read-only comparison. Never put draft data into a purchase or catalogue record.
export function previewShelf(rows,selected,draft){
 const sameGroup=rows.filter(row=>!!row.sample===!!selected.sample);
 const work=row=>row.sample?row.id:row.work_id;
 const neighbors=new Map();
 for(const row of sameGroup){
   if(work(row)===work(selected))continue;
   if(!neighbors.has(work(row))||row.is_original)neighbors.set(work(row),row);
 }
 const cards=[selected,...Array.from(neighbors.values()).slice(0,3)];
 return cards.map((row,i)=>({
   row,price:i===0&&draft?draft.price:row.price_kurus,
   url:i===0&&draft?draft.url:null
 }));
}

const draftChannel="kevser-catalog-refresh";
function announceDraftChange(){
 // A change only invalidates cached state. No member identifiers or data leave this tab.
 try{
   const channel=new BroadcastChannel(draftChannel);
   channel.postMessage("refresh");
   channel.close();
 }catch{/* Focus checks and the transactional version guard remain available. */}
}

export function watchCatalog(refresh){
 let channel;
 try{
   channel=new BroadcastChannel(draftChannel);
   channel.onmessage=e=>{if(e.data==="refresh")refresh()};
 }catch{}
 const restored=event=>{if(event.persisted)refresh()};
 window.addEventListener("pageshow",restored);
 window.addEventListener("focus",refresh);
 return ()=>{
   if(channel){channel.onmessage=null;channel.close()}
   window.removeEventListener("pageshow",restored);
   window.removeEventListener("focus",refresh);
 };
}

export async function draftChanged(member,row,version){
 const latest=await catalogDraft(member,row);
 return (latest?.version??null)!==version;
}

function catalogText(value){
 return String(value??"").toLocaleLowerCase("tr").normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ı","i");
}
export function catalogMatches(rows,query="",names={},group="all"){
 const words=catalogText(query).split(/\s+/).filter(Boolean);
 return rows.filter(row=>{
   if(group!=="all"&&group!==(row.sample?"popular":"classic"))return false;
   if(!words.length)return true;
   const text=catalogText([adminEditionLabel(row,names),row.language].join(" "));
   return words.every(word=>text.includes(word));
 });
}

export function editionSearchPage(rows,query,names,index){
 const matches=catalogMatches(rows,query,names);
 const pages=Math.ceil(matches.length/6);
 const page=Math.max(0,Math.min(index,pages-1));
 return {page,pages,total:matches.length,rows:matches.slice(page*6,page*6+6)};
}

export function draftShelfPage(rows,ids,group,index,query="",names={}){
 const matches=catalogMatches(rows.filter(row=>ids.has(row.id)),query,names,group);
 const pages=Math.ceil(matches.length/8);
 const page=Math.max(0,Math.min(index,pages-1));
 return {page,pages,total:matches.length,rows:matches.slice(page*8,page*8+8)};
}

export async function savedCard(member,row,read=catalogDraft){
 try{
   const saved=await read(member,row);
   if(!saved)return null;
   return checkDraft(row,saved);
 }catch{return null}
}

// One edition per portable file. No account, revision, path or source URL.
function backupEdition(row){
 if(!row?.id||!row.language)throw Error("edition");
 return [row.sample?"popular":"classic",row.id,row.work_id??null,row.language,!!row.is_original,row.title,row.author];
}
export function catalogBackup(row,draft){
 const {price,file}=checkDraft(row,draft);
 const header=new TextEncoder().encode(JSON.stringify({format:"kevser-cover-1",edition:backupEdition(row),
   price,mime:file?.type??null,size:file?.size??0}));
 if(header.length>16384)throw Error("header");
 const length=new DataView(new ArrayBuffer(4));
 length.setUint32(0,header.length);
 return new Blob([length,header,file??""],{type:"application/octet-stream"});
}
export async function restoreCatalogBackup(row,blob){
 if(!(blob instanceof Blob)||blob.size<5)throw Error("format");
 const length=new DataView(await blob.slice(0,4).arrayBuffer()).getUint32(0);
 if(!length||length>16384||length+4>blob.size)throw Error("header");
 const data=JSON.parse(await blob.slice(4,4+length).text());
 if(data?.format!=="kevser-cover-1"||data.size!==blob.size-length-4||
    (data.size===0?data.mime!==null:!["image/jpeg","image/png","image/webp"].includes(data.mime)))throw Error("format");
 if(JSON.stringify(data.edition)!==JSON.stringify(backupEdition(row)))throw Error("edition");
 const file=data.size?blob.slice(length+4,blob.size,data.mime):null;
 return checkDraft(row,{price:data.price,file});
}

export function protectCatalogDraft(win,dirty){
 if(!dirty)return;
 function warn(event){
   event.preventDefault();
   event.returnValue="";
 }
 win.addEventListener("beforeunload",warn);
 return ()=>win.removeEventListener("beforeunload",warn);
}
