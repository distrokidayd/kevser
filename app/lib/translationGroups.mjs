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

export async function studioTranslations(edition,demo,signal,request=fetch){
 if(demo){
   const sample={edition:"example",section:"Birinci bölüm",source:"The rain stopped before dawn.",language:"Türkçe"};
   return translationGroups("example",[
     {...sample,id:"a",translation:"Yağmur gün ağarmadan dindi."},
     {...sample,id:"b",translation:"Şafaktan önce yağmur kesildi."},
     {...sample,id:"c",language:"Français",translation:"La pluie a cessé avant l’aube."}
   ]);
 }
 if(!edition)throw Error("edition");
 const response=await request("/api/book-translations?edition="+encodeURIComponent(edition),{signal,cache:"no-store"});
 if(!response.ok)throw Error("translations");
 const {items}=await response.json();
 if(signal.aborted||!Array.isArray(items))throw Error("unavailable");
 return translationGroups(edition,items.filter(item=>item?.id&&!item.local).map(
   ({id,edition,source,section,language,translation})=>({id,edition,source,section,language,translation})));
}

export function compareTranslations(groups,language,query){
 const phrase=clean(query).toLocaleLowerCase("tr");
 return groups.flatMap(group=>{
   const rows=group.rows.filter(row=>!language||row.language.trim()===language);
   if(!rows.length)return [];
   const text=[group.section,group.source,...rows.map(r=>r.translation)];
   if(!text.some(t=>clean(t).toLocaleLowerCase("tr").includes(phrase)))return [];
   return [{...group,rows}];
 });
}
