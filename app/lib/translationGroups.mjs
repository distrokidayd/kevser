const clean=value=>value.trim().normalize("NFC").replace(/\s+/gu," ");
export function translationGroups(edition,items,local=[]){
  const groups=new Map();
  for(const item of [...local.map(({draft,id})=>({...draft,id,edition,local:true})),
                     ...items.map(row=>({...row,local:false}))]){
    if(item.edition!==edition || !["section","source","language","translation"].every(k=>typeof item[k]==="string" && item[k].trim()))continue;
    const key=JSON.stringify([clean(item.section),clean(item.source)]);
    if(!groups.has(key))groups.set(key,{key,section:item.section,source:item.source,rows:[]});
    const group=groups.get(key);
    if(item.local && group.rows.some(r=>r.local && clean(r.language)===clean(item.language) && clean(r.translation)===clean(item.translation)))continue;
    group.rows.push(item);
  }
  return [...groups.values()];
}
