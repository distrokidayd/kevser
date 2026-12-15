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
