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
 const saved=new Map(items.map(row=>[row.edition_id,row]));
 const available=new Map(catalog.map(ed=>[ed.id,ed]));
 const trial=[];
 for(const edition_id of new Set(ids)){
  const ed=available.get(edition_id);
  if(!ed)continue;
  const real=saved.get(edition_id);
  if(real){
    // A preview can demonstrate a pending edition becoming free without
    // changing the persisted shelf. Removing the trial restores the row.
    if(real.status!=="pending"||ed.price_kurus!==0)continue;
    saved.delete(edition_id);
  }
  const {known,paid}=classicState(ed);
  trial.push({edition_id,classic_editions:ed,trial:true,status:!known?"unknown":paid?"pending":"owned"});
 }
 return [...trial,...saved.values()];
}

export function classicState(edition,status){
 const price=edition?.price_kurus;
 const known=Number.isSafeInteger(price)&&price>=0;
 const paid=known&&price>0;
 const owned=status==="owned";
 const pending=status==="pending"&&paid;
 const newlyFree=status==="pending"&&price===0;
 return {owned,pending,paid,newlyFree,known,
   readable:known&&(owned||price===0),
   group:!known?"unknown":owned?"owned":pending?"pending":newlyFree?"free":null};
}

export function classicShelves(items,works){
 const available=new Set(works.map(book=>book.id));
 const shelves=[];
 for(const trial of [false,true]){
   const groups={owned:[],pending:[],free:[],unknown:[]};
   let total=0;
   for(const item of items){
     if(Boolean(item.trial)!==trial)continue;
     const ed=item.classic_editions;
     const state=classicState(ed,item.status);
     const valid=!item.unavailable && ed && available.has(ed.work_id) && ed.language && item.edition_id &&
       (!ed.id||ed.id===item.edition_id);
     const group=valid && state.group || "unknown";
     groups[group].push(item);
     if(group==="pending")total+=ed.price_kurus;
   }
   if(Object.values(groups).some(rows=>rows.length))shelves.push({trial,groups,total});
 }
 return shelves;
}

// A catalog page can remain open while the library receives newer prices.
export function shelfPrices(items,trialCatalog=[]){
 const prices=new Map(trialCatalog.map(ed=>[ed.id,ed.price_kurus]));
 for(const row of items){
   if(!prices.has(row.edition_id))prices.set(row.edition_id,row.classic_editions?.price_kurus);
 }
 return prices;
}

export function stalePrice(edition,prices){
 return !!prices?.has(edition.id)&&prices.get(edition.id)!==edition.price_kurus;
}

export function classicOffer(edition,library,format){
 const state=classicState(edition,library.statuses[edition.id]);
 const missing=library.trial===true&&(!library.prices?.has(edition.id)||library.unavailable?.has(edition.id));
 const stale=missing||stalePrice(edition,library.prices);
 const ready=!library.loading&&!library.error&&!missing;
 const changed=missing||(stale&&!state.owned);
 const label=library.loading?"Fiyat kontrol ediliyor…":library.error?"Fiyat doğrulanamadı":stale?"Fiyatı yenileyin":!state.known?"Fiyat bilgisi alınamadı":
   state.paid?format(edition.price_kurus):"Ücretsiz";
 return {...state,stale,changed,label,readable:ready&&!changed&&state.readable,download:ready&&edition.source_kind==="catalog"&&
   state.known&&!state.paid&&!stale};
}

export function currentShelf(snapshot,member,sessionId){
 return member&&sessionId&&snapshot?.id===member&&snapshot.sessionId===sessionId?snapshot:null;
}

// Compare with the current catalog even when the edition is not on this member's shelf yet.
// The database still decides ownership from its own price at insertion.
export async function checkShelfOffer(db,edition,expected){
 if(!Number.isSafeInteger(expected)||expected<0)return 400;
 const {data,error}=await db.from("classic_editions").select("id,price_kurus").eq("id",edition).maybeSingle();
 if(error)return 503;
 if(!data)return 404;
 if(data.id!==edition||!classicState(data).known)return 503;
 return data.price_kurus===expected?200:409;
}

export function watchClassicShelf(win,load,clear){
 const doc=win.document;
 let active,stopped=false;
 function suspend(){
   active?.abort();
   active=null;
   clear();
 }
 async function resume(){
   if(stopped||doc.hidden||active)return;
   const current=new AbortController();
   active=current;
   clear();
   try{await load(current.signal)}
   finally{if(active===current)active=null}
 }
 function visibility(){if(doc.hidden)suspend();else resume()}
 function restore(event){if(event.persisted)resume()}
 doc.addEventListener("visibilitychange",visibility);
 win.addEventListener("focus",resume);
 win.addEventListener("pagehide",suspend);
 win.addEventListener("pageshow",restore);
 visibility();
 return ()=>{
   stopped=true;
   active?.abort();
   doc.removeEventListener("visibilitychange",visibility);
   win.removeEventListener("focus",resume);
   win.removeEventListener("pagehide",suspend);
   win.removeEventListener("pageshow",restore);
 };
}

// The preview catalogue is read after the shelf. Keep ownership separate from its current offer.
export function pendingOffers(items,catalog){
 const latest=new Map(catalog.map(ed=>[ed.id,ed]));
 return items.map(row=>{
   if(row.status!=="pending"&&row.status!=="owned")return row;
   const before=row.classic_editions,after=latest.get(row.edition_id);
   if(!before||!after||!classicState(after).known||!before.work_id||!before.language||
      (before.id&&before.id!==row.edition_id)||before.work_id!==after.work_id||before.language!==after.language)
     return {...row,unavailable:true,...(row.status==="owned"?{}:{status:"unknown"})};
   return {...row,classic_editions:{...before,price_kurus:after.price_kurus}};
 });
}
