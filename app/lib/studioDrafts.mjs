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
export function saveStudioDraft(member,{edition,title,filename,chapter,page},blob){
 const version=crypto.randomUUID(),key=studioKey(member,edition,version);
 if(!(blob instanceof Blob)||!blob.size||!title.trim()||!filename||![chapter,page].every(n=>Number.isSafeInteger(n)&&n>=0))
   throw Error("Geçersiz baskı taslağı.");
 const row={edition,title:title.trim(),filename,chapter,page,version,time:Date.now(),size:blob.size};
 return transaction(true,(index,books)=>{
   index.add(row,key);books.add(blob,key);
   return ()=>row;
 });
}
export async function studioIndex(member){
 if(!member)return [];
 const rows=await transaction(false,index=>{
   const req=index.getAll(IDBKeyRange.bound([member],[member,[]]));
   return ()=>req.result;
 });
 return rows.sort((a,b)=>b.time-a.time);
}
export async function readStudioDraft(member,{edition,version}){
 const key=studioKey(member,edition,version);
 const {meta,blob}=await transaction(false,(index,books)=>{
   const row=index.get(key),file=books.get(key);
   return ()=>({meta:row.result,blob:file.result});
 });
 if(!meta||!(blob instanceof Blob)||meta.size!==blob.size)throw Error("Bu taslak silinmiş veya okunamıyor.");
 return {meta,file:new File([blob],meta.filename,{type:"application/epub+zip"})};
}
export function deleteStudioDraft(member,{edition,version}){
 const key=studioKey(member,edition,version);
 return transaction(true,(index,books)=>{
   index.delete(key);books.delete(key);return ()=>true;
 });
}
export async function latestStudioDraft(member,record){
 if(!member||!record?.id||!record.language)return null;
 const edition=record.id+"-"+record.language;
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
 downloadStudioFile(file,meta.filename);
 return true;
}
