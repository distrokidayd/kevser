const day=86400000;
export function planKey(account,demo,userId,loaded){
 if(!loaded)return null;
 if(!demo)return userId && account===userId ? "kevser-studio-work:"+account : null;
 return "kevser-studio-preview:"+JSON.stringify(userId||null);
}
export function readPlan(storage,key,books){
 if(!key)throw Error("Oturum bekleniyor.");
 const raw=storage.getItem(key);
 if(raw===null)return null;
 const plan=JSON.parse(raw);
 if(!books.some(b=>studioPlanId(b)===plan?.id)||!Number.isSafeInteger(plan.start)||plan.start<0||
    plan.start>8640000000000000-20*day||typeof plan.extended!=="boolean")
   throw Error("Plan okunamadı.");
 return plan;
}
export function savePlan(storage,key,previous,next,books){
 const saved=readPlan(storage,key,books);
 if(JSON.stringify(saved)!==JSON.stringify(previous))throw Error("Plan değişti.");
 if(next)storage.setItem(key,JSON.stringify(next));
 else storage.removeItem(key);
}
export function deadline(plan,now){
 const days=plan.extended?20:15;
 const end=plan.start+days*day;
 return {days,end,remaining:Math.max(0,Math.ceil((end-now)/day))};
}

export function studioPlanId(book){
 return book.editionId&&book.editionId!==book.id+"-"+(book.baseLanguage||book.language)?book.editionId:book.id;
}

// Only the local EPUB list supplies filenames. Never use a private storage path as a URL.
export function studioShelf(catalog,editions){
 const sources=new Map(catalog.map(b=>[b.id,b]));
 const rows=[];
 for(const ed of editions){
   if(ed.source_kind!=="catalog"||ed.price_kurus!==0)continue;
   const source=sources.get(ed.source_ref),work=sources.get(ed.work_id);
   if(!work||!source||source.language!==ed.language||typeof ed.id!=="string")continue;
   const base=work.id+"-"+ed.language;
   if(ed.id!==base&&(!ed.id.startsWith(base+"-")||! /^(?:-[a-z0-9]{1,32})+$/.test(ed.id.slice(base.length))))continue;
   rows.push({...work,baseLanguage:work.language,language:ed.language,sourceId:source.id,editionId:ed.id,cover:source.cover});
 }
 return rows.sort((a,b)=>catalog.indexOf(sources.get(a.id))-catalog.indexOf(sources.get(b.id))||a.editionId.localeCompare(b.editionId));
}
