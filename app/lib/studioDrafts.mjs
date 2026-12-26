// Append-only local EPUB copies. Metadata can be listed without loading any EPUB.
export function studioKey(member,edition,version){
 if(!member||!edition||!version||![member,edition,version].every(v=>typeof v==="string"))throw Error("Eksik taslak kimliği.");
 return [member,edition,version];
}
async function transaction(write,run){
 const db=await new Promise((resolve,reject)=>{
   const open=indexedDB.open("kevser-studio-epub",1);
   open.onupgradeneeded=()=>{open.result.createObjectStore("index");open.result.createObjectStore("books")};
   open.onsuccess=()=>resolve(open.result);
   open.onerror=()=>reject(open.error);
 });
 try{
   return await new Promise((resolve,reject)=>{
     const tx=db.transaction(["index","books"],write?"readwrite":"readonly");
     tx.onabort=()=>reject(tx.error||Error("Depolama işlemi tamamlanamadı."));
     try{
       const done=run(tx.objectStore("index"),tx.objectStore("books"));
       tx.oncomplete=()=>resolve(done());
     }catch(error){tx.abort();reject(error)}
   });
 }finally{db.close()}
}
export async function saveStudioDraft(member,{edition,title,filename,chapter,page},blob){
 const version=crypto.randomUUID(),key=studioKey(member,edition,version);
 if(!(blob instanceof Blob)||!blob.size||!title.trim()||!filename||![chapter,page].every(n=>Number.isSafeInteger(n)&&n>=0))
   throw Error("Geçersiz baskı taslağı.");
 const contentId=await localStudioEdition(blob);
 const row={contentId,edition,title:title.trim(),filename,chapter,page,version,time:Date.now(),size:blob.size};
 return transaction(true,(index,books)=>{
   // String keys sit outside the array-key range used by the shelf.
   // Allocate in the same write transaction, even across two open tabs.
   const counter="sequence:"+member;
   const last=index.get(counter);
   last.onsuccess=()=>{
     row.sequence=(last.result??0)+1;
     index.put(row.sequence,counter);
     index.add(row,key);
   };
   books.add(blob,key);
   return ()=>row;
 });
}
export function newestStudioFirst(a,b){
 return (b.sequence??0)-(a.sequence??0)||b.time-a.time;
}
function validSnapshot(meta,key){
 return key.length===3&&meta?.edition===key[1]&&meta?.version===key[2]&&
   (meta.contentId===undefined||typeof meta.contentId==="string"&&/^file-[a-f0-9]{64}$/.test(meta.contentId))&&
   [meta.edition,meta.version,meta.filename,meta.title].every(v=>typeof v==="string"&&v.trim())&&
   [meta.chapter,meta.page,meta.time,meta.size,meta.sequence??0].every(n=>Number.isSafeInteger(n)&&n>=0)&&meta.size>0;
}
export async function studioSnapshot(member){
 if(!member)return {rows:[],skipped:0};
 return transaction(false,(index,books)=>{
   const range=IDBKeyRange.bound([member],[member,[]]);
   const metadata=index.getAll(range),keys=index.getAllKeys(range),files=books.getAllKeys(range);
   return ()=>{
     const available=new Set(files.result.map(key=>JSON.stringify(key)));
     const rows=metadata.result.filter((row,i)=>{
       const key=keys.result[i];
       return validSnapshot(row,key)&&available.has(JSON.stringify(key));
     });
     return {rows:rows.sort(newestStudioFirst),skipped:metadata.result.length-rows.length};
   };
 });
}
export async function studioIndex(member){
 return (await studioSnapshot(member)).rows;
}
export async function readStudioDraft(member,{edition,version}){
 const key=studioKey(member,edition,version);
 const {meta,blob}=await transaction(false,(index,books)=>{
   const row=index.get(key),file=books.get(key);
   return ()=>({meta:row.result,blob:file.result});
 });
 if(!validSnapshot(meta,key)||!(blob instanceof Blob)||meta.size!==blob.size)throw Error("Bu taslak silinmiş veya okunamıyor.");
 // Older local versions have size and identity metadata only.
 if(meta.contentId!==undefined&&await localStudioEdition(blob)!==meta.contentId)
   throw Error("EPUB içeriği kayıtlı sürümle eşleşmiyor. Önceki bir sürümü seçin.");
 return {meta,file:new File([blob],meta.filename,{type:"application/epub+zip"})};
}
export function deleteStudioDraft(member,{edition,version}){
 const key=studioKey(member,edition,version);
 return transaction(true,(index,books)=>{
   index.delete(key);books.delete(key);return ()=>true;
 });
}
export function studioEdition(record){
 const base=record.id+"-"+record.language;
 if(record.editionId==null||record.editionId===base)return base;
 if(typeof record.editionId!=="string"||!record.editionId.startsWith(base+"-")||
   !/^(?:-[a-z0-9]{1,32})+$/.test(record.editionId.slice(base.length)))throw Error("Baskı kodu uyuşmuyor.");
 return record.editionId;
}

export function studioFilename({filename,edition,version}){
 const clean=s=>s.replace(/[\\/:*?"<>|\x00-\x1f]/g,"-");
 const base=Array.from(clean(filename.replace(/\.epub$/i,""))).slice(0,80).join("").trim()||"Kevser";
 const suffix=edition.startsWith("file-")?"":clean(edition);
 const stem=suffix&&base!==suffix?(suffix.startsWith(base+"-")?suffix:base+"-"+suffix):base;
 return stem+"-"+(version?"surum-"+clean(version).slice(0,8):"duzenlenmis")+".epub";
}

export async function latestStudioDraft(member,record){
 if(!member||!record?.id||!record.language)return null;
 const edition=studioEdition(record);
 return (await studioIndex(member)).find(row=>row.edition===edition)||null;
}
export function downloadStudioFile(blob,filename){
 const link=document.createElement("a");
 const url=URL.createObjectURL(blob);
 try{
   link.href=url;
   link.download=filename;
   link.click();
 }finally{setTimeout(()=>URL.revokeObjectURL(url),30000)}
}
export async function exportStudioDraft(member,row,stillActive){
 const {file,meta}=await readStudioDraft(member,row);
 if(!stillActive())return false;
 downloadStudioFile(file,studioFilename(meta));
 return true;
}

// Keep identity local. Renaming a file must not detach its saved drafts.
export async function localStudioEdition(file){
 const bytes=await file.arrayBuffer();
 const digest=await crypto.subtle.digest("SHA-256",bytes);
 return "file-"+Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,"0")).join("");
}

export async function latestLocalDraft(member,edition){
 if(!member||!/^file-[a-f0-9]{64}$/.test(edition))return null;
 return (await studioIndex(member)).find(row=>row.edition===edition)||null;
}

// Offer an older copy from this account and edition without reopening it automatically.
export async function priorStudioDraft(member,failed){
 if(!member||!failed?.edition||!failed.version)return null;
 const rows=await studioIndex(member);
 return rows.find(row=>row.edition===failed.edition&&row.version!==failed.version&&
   newestStudioFirst(row,failed)>0)??null;
}
