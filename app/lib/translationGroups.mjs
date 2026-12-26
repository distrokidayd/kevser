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
 return translationGroups(edition,await readTranslations(edition,signal,request));
}

export async function readTranslations(edition,signal,request=fetch){
 const url="/api/book-translations?edition="+encodeURIComponent(edition);
 const seen=new Set(),rows=new Map();
 let cursor=null;
 do{
   if(signal.aborted)throw Error("cancelled");
   const response=await request(url+(cursor?"&after="+encodeURIComponent(cursor):""),{signal,cache:"no-store"});
   if(!response.ok)throw Error("translations");
   const {items,next}=await response.json();
   if(signal.aborted||!Array.isArray(items))throw Error("unavailable");
   for(const item of items){
     if(!item?.id||item.local||item.edition!==edition)continue;
     const {id,source,section,language,translation}=item;
     rows.set(id,{id,edition,source,section,language,translation});
   }
   if(next==null)break;
   if(typeof next!=="string"||!next||seen.has(next))throw Error("pagination");
   seen.add(next);
   cursor=next;
 }while(cursor);
 return [...rows.values()];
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

export function comparisonPage(groups,anchor){
 const start=anchor?groups.findIndex(group=>group.rows.some(row=>row.id===anchor)):-1;
 const page=Math.floor(Math.max(0,start)/6);
 const at=index=>groups[index*6]?.rows[0]?.id;
 return {page,pages:Math.ceil(groups.length/6),rows:groups.slice(page*6,page*6+6),
   previous:at(page-1),next:at(page+1),missing:!!anchor&&start<0};
}

export function savedComparisonId(versions,current,draft){
  const fields=["section","source","language","translation"];
  const saved=versions.find(row=>row.id===current)?.draft;
  if(!saved||!fields.every(key=>typeof draft?.[key]==="string"&&draft[key].trim()&&draft[key]===saved[key]))return null;
  // Equal local copies collapse to the first version in translationGroups.
  return versions.find(row=>fields.every(key=>typeof row.draft?.[key]==="string"&&
    clean(row.draft[key])===clean(saved[key])))?.id??null;
}
