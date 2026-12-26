const day=86400000;
export function planKey(account,demo,userId,loaded){
 if(!loaded)return null;
 if(!demo)return userId && account===userId ? "kevser-studio-work:"+account : null;
 return "kevser-studio-preview:"+JSON.stringify(userId||null);
}
export function studioSession({account,approvedSession,demo=false,ownerLink=null},{userId,isLoaded,sessionId}){
 if(!demo&&(!sessionId||sessionId!==approvedSession))return null;
 const planId=planKey(account,demo,userId,isLoaded);
 if(!planId)return null;
 return {
   planId,
   member:userId?JSON.stringify([demo?"preview":"publisher",userId]):null,
   ownerLink:demo?null:ownerLink
 };
}
function checkedPlan(plan,books,allowMissing){
 const known=books.some(b=>studioPlanId(b)===plan?.id);
 const offline=allowMissing&&typeof plan?.id==="string"&&/^\d+(?:-[a-z]{2,3}(?:-[a-z0-9]{1,32})*)?$/.test(plan.id);
 if((!known&&!offline)||!Number.isSafeInteger(plan?.start)||plan.start<0||
    plan.start>8640000000000000-20*day||typeof plan.extended!=="boolean")
   throw Error("Plan okunamadı.");
 return plan;
}
export function readPlan(storage,key,books,allowMissing=false){
 if(!key)throw Error("Oturum bekleniyor.");
 const raw=storage.getItem(key);
 if(raw===null)return null;
 return checkedPlan(JSON.parse(raw),books,allowMissing);
}
export function savePlan(storage,key,previous,next,books,replaceMissing=false){
 const saved=readPlan(storage,key,books,replaceMissing);
 if(JSON.stringify(saved)!==JSON.stringify(previous))throw Error("Plan değişti.");
 if(next)storage.setItem(key,JSON.stringify(checkedPlan(next,books,false)));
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

export function extensionOffer(plan,now){
 if(!plan||plan.extended)return null;
 const next={...plan,extended:true};
 const {end}=deadline(next,now);
 return now<end?{next,end}:null;
}

export function studioCoverPaths(catalog,editions){
 const paths=new Map();
 for(const book of studioShelf(catalog,editions)){
   if(typeof book.cover==="string"&&/^\d+-kapak\.(png|jpe?g|webp)$/i.test(book.cover))
     paths.set(book.editionId,"/eserler/"+book.cover);
 }
 return paths;
}

export function planTimeLeft(end,now){
 const span=end-now;
 if(span<=0)return "Süre doldu";
 if(span>=day){
   const hours=Math.floor(span%day/3600000);
   return Math.floor(span/day)+" gün"+(hours?" "+hours+" saat":"")+" kaldı";
 }
 const minutes=Math.floor(span/60000);
 if(!minutes)return "Bir dakikadan az kaldı";
 const hours=Math.floor(minutes/60);
 return [hours&&hours+" saat",minutes%60&&minutes%60+" dakika"].filter(Boolean).join(" ")+" kaldı";
}

export function planTickDelay(plan,now){
 if(!plan)return null;
 const end=plan.start+20*day;
 if(now>=end)return null;
 const original=plan.start+15*day;
 const left=(!plan.extended&&now<original?original:end)-now;
 if(left<=day)return Math.min(left,left%60000+1);
 return Math.min(left-day,left%3600000+1);
}

export function watchPlan(win,doc,key,storage,restore){
 const visible=()=>{if(!doc.hidden)restore(false)};
 const back=event=>{if(event.persisted)visible()};
 const sync=event=>{
   if(event.key!==key&&event.key!==null)return;
   try{if(event.storageArea!==storage())return}
   catch{restore(false);return}
   restore(true);
 };
 win.addEventListener("storage",sync);
 win.addEventListener("pageshow",back);
 doc.addEventListener("visibilitychange",visible);
 return ()=>{
   win.removeEventListener("storage",sync);
   win.removeEventListener("pageshow",back);
   doc.removeEventListener("visibilitychange",visible);
 };
}

export function comparisonSource(memory,books,current){
 const follows=memory.edition==null;
 const id=follows?current?.editionId:memory.edition;
 const selected=id&&books.some(b=>b.editionId===id)?id:"";
 return {selected,option:follows?"plan":selected,missing:!!id&&!selected};
}

export function rememberComparison(memory,selected,view){
 return {...memory,positions:new Map(memory.positions).set(selected,view)};
}
