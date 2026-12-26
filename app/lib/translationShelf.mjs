export const blank=()=>({section:"",source:"",language:"Türkçe",translation:""});
const prefix=(key,member)=>key+":v2:"+encodeURIComponent(member||"guest")+":";
function fields(value){
  const item=blank();
  for(const key of Object.keys(item))if(typeof value?.[key]==="string")item[key]=value[key];
  return item;
}
export function readShelf(storage,key,member){
  const rows=[],start=prefix(key,member);
  for(let i=0;i<storage.length;i++){
    const id=storage.key(i);
    if(!id?.startsWith(start))continue;
    try{
      const {time,draft}=JSON.parse(storage.getItem(id));
      if(Number.isFinite(time)&&draft)rows.push({id,time,draft:fields(draft)});
    }catch{}
  }
  if(!member){
    try{
      const old=JSON.parse(storage.getItem(key));
      if(old)rows.push({id:key,time:0,draft:fields(old)});
    }catch{}
  }
  return rows.sort((a,b)=>b.time-a.time);
}
export function saveVersion(storage,key,member,draft){
  const clean=fields(draft);
  if(![clean.source,clean.section,clean.translation].some(s=>s.trim()))return null;
  const copy=readShelf(storage,key,member).find(item=>JSON.stringify(item.draft)===JSON.stringify(clean));
  if(copy)return copy;
  const row={id:prefix(key,member)+crypto.randomUUID(),time:Date.now(),draft:clean};
  storage.setItem(row.id,JSON.stringify(row));
  return row;
}
export function draftIndex(storage,member,catalog){
  if(!member)return [];
  const works=new Map(catalog.map(book=>[book.id,book]));
  const rows=[];
  for(let i=0;i<storage.length;i++){
    const id=storage.key(i);
    const match=/^kevser-ceviri-taslagi:(\d+)-([a-z]{2,3})(?:-[a-z0-9]{1,32})*:v2:([^:]+):([a-f0-9-]{36})$/.exec(id);
    if(!match||match[3]!==encodeURIComponent(member))continue;
    const book=works.get(match[1]);
    if(!book)continue;
    try{
      const {time,draft}=JSON.parse(storage.getItem(id));
      if(Number.isFinite(time)&&draft)rows.push({...book,editionId:id.split(':')[1],language:match[2],version:match[4],time,
        section:fields(draft).section,target:fields(draft).language});
    }catch{}
  }
  return rows.sort((a,b)=>b.time-a.time);
}
export function draftFile(edition,draft){
  return JSON.stringify({format:"kevser-ceviri-1",edition,draft:fields(draft)},null,2);
}
export function importDraft(text,edition){
  let item;
  try{item=JSON.parse(text)}catch{}
  if(item?.format!=="kevser-ceviri-1")throw Error("Geçerli bir Kevser çeviri taslağı seçin.");
  if(item.edition!==edition)throw Error("Bu dosya başka bir baskıya ait. İlgili baskının Çeviriler sekmesinde açın.");
  for(const [name,max] of Object.entries({section:200,language:60,source:12000,translation:12000})){
    if(typeof item.draft?.[name]!=="string"||item.draft[name].length>max)throw Error("Taslak alanları eksik veya çok uzun.");
  }
  return fields(item.draft);
}

// A reopened session can have the same member and edition as a closed one.
export function draftOperations(){
  let active;
  function cancel(){
    active?.abort();
    active=null;
  }
  return {cancel,start(){
    cancel();
    active=new AbortController();
    return active.signal;
  }};
}

export function watchTranslationShelf(win,doc,key,member,current,refresh){
  const start=prefix(key,member);
  function reload(){
    let rows;
    try{rows=readShelf(win.localStorage,key,member)}catch{refresh(null,false);return}
    refresh(rows,!!current&&!rows.some(row=>row.id===current));
  }
  function changed(event){
    if(event.key!==null&&!event.key.startsWith(start)&&(member||event.key!==key))return;
    try{if(event.storageArea!==win.localStorage)return}catch{refresh(null,false);return}
    reload();
  }
  function visible(){if(!doc.hidden)reload()}
  function restored(event){if(event.persisted)visible()}
  win.addEventListener("storage",changed);
  win.addEventListener("pageshow",restored);
  doc.addEventListener("visibilitychange",visible);
  return ()=>{
    win.removeEventListener("storage",changed);
    win.removeEventListener("pageshow",restored);
    doc.removeEventListener("visibilitychange",visible);
  };
}
