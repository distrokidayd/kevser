const key=id=>"kevser:classic-trial:v1:"+encodeURIComponent(id);
export function trialIds(storage,id){
 if(!id)return [];
 const raw=JSON.parse(storage.getItem(key(id))||"[]");
 return Array.isArray(raw)?[...new Set(raw.filter(v=>typeof v==="string"&&v.length<=100))]:[];
}
export function changeTrial(storage,id,edition,add){
 if(!id||!edition)throw Error("Eksik baskı veya hesap.");
 const ids=trialIds(storage,id).filter(value=>value!==edition);
 if(add)ids.unshift(edition);
 storage.setItem(key(id),JSON.stringify(ids));
}
export function mergeTrial(items,catalog,ids){
 const saved=new Set(items.map(row=>row.edition_id));
 const available=new Map(catalog.map(ed=>[ed.id,ed]));
 const trial=[];
 for(const edition_id of new Set(ids)){
  const ed=available.get(edition_id);
  if(!ed||saved.has(edition_id))continue;
  trial.push({edition_id,classic_editions:ed,trial:true,status:ed.price_kurus>0?"pending":"owned"});
 }
 return [...trial,...items];
}
