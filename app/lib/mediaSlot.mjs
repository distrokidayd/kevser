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
 const db=await new Promise((resolve,reject)=>{
   const open=indexedDB.open("kevser-media-drafts",1);
   open.onupgradeneeded=()=>open.result.createObjectStore("clips");
   open.onerror=()=>reject(open.error);
   open.onsuccess=()=>resolve(open.result);
 });
 try{
   const value=await new Promise((resolve,reject)=>{
     const tx=db.transaction("clips",row||action==="remove"?"readwrite":"readonly");
     const s=tx.objectStore("clips");
     const r=row?s.put(row,key):action==="remove"?s.delete(key):action==="check"?s.count(key):s.get(key);
     tx.oncomplete=()=>resolve(r.result);
     tx.onabort=()=>reject(tx.error||Error("abort"));
   });
   return {exists:!!value,row:action==="read"&&value?mediaRow(tab,value):null};
 }finally{db.close()}
}
