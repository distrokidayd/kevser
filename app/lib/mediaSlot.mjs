import {popularEdition} from "./popularLibrary.mjs";
// One replaceable local draft per signed-in member, edition and medium.
export function slotKey(member,edition,tab){
 if(!member||!edition||![1,2].includes(tab))throw Error("scope");
 return JSON.stringify([member,edition,tab]);
}
export function mediaRow(tab,{blob,name,fields}){
 const ext=typeof name==="string"&&name.includes(".")&&name.split(".").pop().toLowerCase();
 const allowed=tab===1?"mp4 webm mov m4v ppt pptx odp gif webp apng png jpg jpeg":tab===2?"mp3 wav m4a aac ogg webm flac":"";
 if(!ext||!allowed.split(" ").includes(ext)||!(blob instanceof Blob)||!blob.size||
   /^(text\/|image\/svg|application\/(xhtml|javascript))/.test(blob.type)||
   (tab===1?/^audio\//:/^(video|image)\//).test(blob.type))throw Error("media");
 const {kind,otherKind,title,summary,language,scope,section,ranges}=fields;
 if(![kind,otherKind,title,summary,language,section].every(x=>typeof x==="string")||
    !["all","one","other"].includes(scope)||!Array.isArray(ranges)||
    !ranges.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(x=>typeof x==="string")))throw Error("fields");
 return {blob,name,fields:{kind,otherKind,title,summary,language,scope,section,ranges}};
}
export async function mediaSlot(member,edition,request){
 const {action,tab}=request,key=slotKey(member,edition,tab);
 if(!["check","read","save","remove"].includes(action))throw Error("action");
 const row=action==="save"?mediaRow(tab,request):null;
 const db=await openClips();
 try{
   const value=await new Promise((resolve,reject)=>{
     const tx=db.transaction("clips",row||action==="remove"?"readwrite":"readonly");
     const s=tx.objectStore("clips");
     // Compare and write in one transaction. A stale tab must never
     // silently replace or delete another tab's newer recording.
     const r=s.get(key);
     let current,conflict=false;
     r.onsuccess=()=>{
       current=r.result;
       if(action==="check")return;
       if((current?.version??(current?"legacy":null))!==request.version){
         conflict=true;
         return;
       }
       if(action==="read")return;
       if(row){
         current={...row,version:crypto.randomUUID(),savedAt:Date.now()};
         s.put(current,key);
       }else{
         s.delete(key);
         current=undefined;
       }
     };
     tx.oncomplete=()=>resolve({current,conflict});
     tx.onabort=()=>reject(tx.error||Error("abort"));
   });
   const {current,conflict}=value;
   if(!conflict&&(row||action==="remove"))announceMediaChange();
   const info=current?{name:current.name,size:current.blob.size,savedAt:current.savedAt,version:current.version??"legacy"}:null;
   return {exists:!!current,info,conflict,row:action==="read"&&!conflict&&current?mediaRow(tab,current):null};
 }finally{db.close()}
}
function openClips(){
 return new Promise((resolve,reject)=>{
   const open=indexedDB.open("kevser-media-drafts",1);
   open.onupgradeneeded=()=>open.result.createObjectStore("clips");
   open.onerror=()=>reject(open.error);
   open.onsuccess=()=>resolve(open.result);
 });
}

export function mediaTarget(hash){
 const m=/^#medya-taslagi-([12])-(legacy|[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/i.exec(hash);
 return m?{tab:Number(m[1]),version:m[2]}:null;
}

export function mediaEntry(key,value,member,catalog,samples=[]){
 try{
   const [owner,edition,tab]=JSON.parse(key);
   if(owner!==member||key!==slotKey(member,edition,tab)||typeof edition!=="string")return null;
   const match=/^(\d+)-([a-z]{2,3})(?:-[a-z0-9]{1,32})*$/.exec(edition);
   let book=match&&catalog.find(b=>b.id===match[1]);
   if(!book){
     const sample=samples.find(item=>popularEdition(item,samples).id===edition);
     if(!sample)return null;
     const {language,href}=popularEdition(sample,samples);
     book={title:sample[0],author:sample[1],language,popularPath:href};
   }
   const version=value.version??"legacy";
   if(!mediaTarget("#medya-taslagi-"+tab+"-"+version))return null;
   const {fields,name}=mediaRow(tab,value);
   return {...book,edition,language:match?.[2]||book.language,version,mediaTab:tab,
     time:Number.isFinite(value.savedAt)?value.savedAt:0,
     kind:tab===1?"Görüntü aktarımı":"Ses",draftTitle:fields.title.trim()||name,
     section:fields.scope==="one"?fields.ranges.map(r=>r.join("–")).join(", "):fields.scope==="other"?fields.section:"Bütün kitap"};
 }catch{return null}
}

export async function mediaIndex(member,catalog,samples=[]){
 if(!member)return [];
 const db=await openClips();
 try{
   return await new Promise((resolve,reject)=>{
     const prefix="["+JSON.stringify(member)+",";
     const tx=db.transaction("clips","readonly");
     const cursor=tx.objectStore("clips").openCursor(IDBKeyRange.bound(prefix,prefix+"\uffff"));
     const entries=[];
     cursor.onsuccess=()=>{
       const c=cursor.result;
       if(!c)return;
       const item=mediaEntry(c.key,c.value,member,catalog,samples);
       if(item)entries.push(item);
       c.continue();
     };
     tx.oncomplete=()=>resolve(entries.sort((a,b)=>b.time-a.time));
     tx.onabort=()=>reject(tx.error||Error("abort"));
   });
 }finally{db.close()}
}
// Only invalidate the index. No member, book, title or file crosses tabs.
const mediaChannel="kevser-media-drafts-v1";
function announceMediaChange(){
 let channel;
 try{
   channel=new BroadcastChannel(mediaChannel);
   channel.postMessage("refresh");
 }catch{/* Profile also reloads on focus and pageshow. */}
 finally{channel?.close()}
}
export function watchMediaIndex(refresh){
 try{
   const channel=new BroadcastChannel(mediaChannel);
   channel.onmessage=e=>{if(e.data==="refresh")refresh()};
   return ()=>{channel.onmessage=null;channel.close()};
 }catch{return ()=>{}}
}

export async function mediaDownload(member,{edition,mediaTab,version}){
 const result=await mediaSlot(member,edition,{action:"read",tab:mediaTab,version});
 if(!result.row||result.info.version!==version)throw Error("stale");
 const {blob,name}=result.row;
 const ext=name.split(".").pop().toLowerCase();
 const base=name.slice(0,-ext.length-1).replace(/[^\p{L}\p{N} _-]/gu,"_").trim().slice(0,100);
 return {blob,name:"Kevser-"+(base||"medya")+"."+ext};
}

export function watchProfileDrafts(win,readMedia,showMedia,readText,clearText,subscribe=watchMediaIndex){
 const doc=win.document;
 let suspended=false,closed=false,sequence=0;
 function hide(){
   suspended=true;
   sequence++;
   showMedia([]);
   clearText();
 }
 async function media(){
   if(closed||suspended||doc.hidden)return;
   const id=++sequence;
   let rows;
   try{rows=await readMedia()}catch{rows=null}
   if(id===sequence&&!closed&&!suspended&&!doc.hidden)showMedia(rows);
 }
 function text(){if(!closed&&!suspended&&!doc.hidden)readText()}
 function resume(){
   if(closed||doc.hidden)return;
   suspended=false;
   text();
   media();
 }
 function visibility(){if(doc.hidden)hide();else resume()}
 function restore(event){if(event.persisted)resume()}
 const stop=subscribe(media);
 win.addEventListener("storage",text);
 win.addEventListener("focus",resume);
 win.addEventListener("pageshow",restore);
 win.addEventListener("pagehide",hide);
 doc.addEventListener("visibilitychange",visibility);
 visibility();
 return ()=>{
   closed=true;
   stop();
   win.removeEventListener("storage",text);
   win.removeEventListener("focus",resume);
   win.removeEventListener("pageshow",restore);
   win.removeEventListener("pagehide",hide);
   doc.removeEventListener("visibilitychange",visibility);
 };
}
