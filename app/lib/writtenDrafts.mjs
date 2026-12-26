import {popularEdition} from "./popularLibrary.mjs";
const categories=["Şerh","Yorum","Tahlil","İnceleme","Eleştiri","Deneme","Karşılaştırma","Okuma notu","Diğer"];
import {languageNames} from "./languageNames.mjs";
const languages=Object.values(languageNames);
// One immutable snapshot per save. The parent supplies the signed-in member
// and the current edition. Neither identifier comes from an iframe message.
function prefix(member,edition){
  if(!member||!edition)throw Error("Giriş ve baskı bilgisi gerekli.");
  return "kevser:written:v1:"+JSON.stringify([member,edition])+":";
}
function valid(d){
  return d && ["kind","otherKind","title","summary","language","scope","section","body"].every(k=>typeof d[k]==="string")
    && d.title.length<=60 && d.summary.length<=140 && d.section.length<=20 && d.otherKind.length<=40
    && ["all","one","other"].includes(d.scope)
    && Array.isArray(d.ranges) && d.ranges.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(v=>typeof v==="string"&&v.length<=32))
    && Array.isArray(d.links)&&d.links.every(v=>typeof v==="string");
}
export function saveWritten(storage,member,edition,draft,allowed){
  const start=prefix(member,edition);
  if(!valid(draft)||(!draft.title.trim()&&!draft.body.trim()&&!draft.summary.trim()))throw Error("Önce başlık, açıklama veya metin yazın.");
  const version=crypto.randomUUID();
  storage.setItem(start+version,JSON.stringify({...draft,time:Date.now(),links:draft.links.filter(v=>allowed.includes(v))}));
  return version;
}
export function writtenList(storage,member,edition){
  const start=prefix(member,edition),list=[];
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i);
    if(!key?.startsWith(start))continue;
    try{
      const d=JSON.parse(storage.getItem(key));
      if(valid(d)&&Number.isFinite(d.time))list.push({version:key.slice(start.length),title:d.title||d.body.slice(0,48)||d.summary.slice(0,48),time:d.time});
    }catch{}
  }
  return list.sort((a,b)=>b.time-a.time);
}
export function readWritten(storage,member,edition,version,allowed,onUnavailable){
  if(typeof version!=="string"||!/^[-a-f0-9]{36}$/.test(version))return null;
  const d=JSON.parse(storage.getItem(prefix(member,edition)+version));
  if(!valid(d))return null;
  const links=d.links.filter(v=>v!==edition&&allowed.includes(v));
  if(links.length<d.links.length)onUnavailable?.(d.links.length-links.length);
  return {...d,links};
}

// This module is shared by the local review and the server endpoint.
// Edition membership and active seals must also be checked inside the transaction.
export function writtenSubmission(d) {
  if(!valid(d)||!d.body.trim()||!d.title.trim())throw Error("Başlık ve katkı metni gereklidir.");
  if(!categories.includes(d.kind)||
    !languages.includes(d.language))throw Error("Tür veya dil geçersiz.");
  const category=(d.kind==="Diğer"?d.otherKind:d.kind).trim();
  if(!category)throw Error("Katkı türünü belirtin.");
  const section={scope:d.scope};
  if(d.scope==="other"){
    if(!d.section.trim())throw Error("Bölüm adını yazın.");
    section.label=d.section.trim();
  }else if(d.scope==="one"){
    if(!d.ranges.length)throw Error("Sayfa aralığı ekleyin.");
    section.ranges=d.ranges.map(pair=>{
      const [a,b]=pair.map(Number);
      if(!pair.every(s=>/^\d+$/.test(s))||!Number.isSafeInteger(a)||!Number.isSafeInteger(b)||a<1||b<a)
        throw Error("Sayfa aralıklarını kontrol edin.");
      return [a,b];
    });
  }
  return {p_content:d.body,p_title:d.title.trim(),p_summary:d.summary.trim(),p_language:d.language,p_section:section,p_category:category,p_linked:[...new Set(d.links)].sort()};
}
export function sectionLabel(s){
  return s?.scope==="one"?"Sayfa "+s.ranges.map(r=>r.join("–")).join(", "):s?.scope==="other"?s.label:"Bütün kitap";
}
export function sectionForEdition(meta,edition){
  if(!meta)return true;
  return !edition||meta.origin===edition||meta.linked.includes(edition);
}

const versionPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
export function writtenTarget(hash){
  const v=hash?.startsWith("#yazi-surumu-")?hash.slice("#yazi-surumu-".length):"";
  return versionPattern.test(v)?v:null;
}

// Use only catalogue paths, never addresses supplied by browser storage.
export function writtenIndex(storage,member,catalog,samples=[]){
  if(!member)return [];
  const lead="kevser:written:v1:["+JSON.stringify(member)+",";
  const classics=new Map(catalog.map(b=>[b.id,b]));
  const popular=new Map(samples.map(row=>{
    const {id,language,href}=popularEdition(row,samples);
    return [id,{title:row[0],author:row[1],language,popularPath:href}];
  }));
  const rows=[];
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i);
    if(!key?.startsWith(lead))continue;
    const end=key.lastIndexOf(":"),version=key.slice(end+1);
    if(!versionPattern.test(version))continue;
    let edition;
    try{[,edition]=JSON.parse(key.slice("kevser:written:v1:".length,end))}catch{continue}
    if(typeof edition!=="string"||!edition||prefix(member,edition)+version!==key)continue;
    const match=/^(\d+)-([a-z]{2,3})(?:-[a-z0-9]{1,32})*$/.exec(edition);
    const book=match?classics.get(match[1]):popular.get(edition);
    if(!book)continue;
    let d;
    try{d=JSON.parse(storage.getItem(key))}catch{continue}
    if(!valid(d)||!Number.isFinite(d.time))continue;
    rows.push({...book,edition,language:match?.[2]||book.language,version,time:d.time,written:true,
      kind:d.kind==="Diğer"?d.otherKind||"Diğer":d.kind,
      draftTitle:d.title.trim()||d.body.trim().slice(0,55)||d.summary.slice(0,55),
      section:d.scope==="one"?d.ranges.map(r=>r.join("–")).join(", "):d.scope==="other"?d.section:"Bütün kitap"});
  }
  return rows.sort((a,b)=>b.time-a.time);
}

// Export only editable values. The source account, votes and publication flags
// are never included or trusted. Import always creates a separate local version.
const writtenFormat="kevser-yazi-1";
function portableFields(d){
  if(!valid(d)||!categories.includes(d.kind)||!languages.includes(d.language)||
     (!d.title.trim()&&!d.summary.trim()&&!d.body.trim())||
     d.ranges.length>1000||d.links.length>1000||
     (d.scope==="one"?d.ranges.length===0:d.ranges.length!==0)||
     d.ranges.some(pair=>pair.some(v=>v!==""&&!/^\d+$/.test(v))))
    throw Error("Yazı taslağının alanları geçersiz veya eksik.");
  const {kind,otherKind,title,summary,language,scope,section,body,ranges,links}=d;
  return {kind,otherKind,title,summary,language,scope,section,body,ranges,links};
}
export function exportWritten(edition,draft){
  if(typeof edition!=="string"||!edition)throw Error("Baskı seçilmedi.");
  return JSON.stringify({format:writtenFormat,edition,draft:portableFields(draft)},null,2);
}
export function importWritten(storage,member,edition,raw,allowed){
  let doc;
  try{doc=JSON.parse(raw)}catch{}
  if(doc?.format!==writtenFormat)throw Error("Kevser yazı taslağı (.json) seçin.");
  if(doc.edition!==edition)throw Error("Bu taslak başka bir baskıya ait. Kaydettiğiniz baskının sayfasından içe aktarın.");
  const draft=portableFields(doc.draft);
  if(draft.links.some(id=>id===edition||!allowed.includes(id)))
    throw Error("Bağlı baskılardan biri bu kitabın seçeneklerinde yok. Dosyanız değiştirilmedi.");
  return saveWritten(storage,member,edition,draft,allowed);
}

// Back up the exact saved snapshot, including links no longer in the catalog.
// Import still checks every linked edition against the current book.
export function exportWrittenVersion(storage,member,edition,version){
  if(typeof version!=="string"||!versionPattern.test(version))throw Error("Geçersiz sürüm.");
  const row=JSON.parse(storage.getItem(prefix(member,edition)+version));
  if(!Number.isFinite(row?.time))throw Error("Sürüm bulunamadı.");
  return exportWritten(edition,row);
}

export function submissionMatches(member,body){
 return typeof member==="string"&&member.length>0&&body?.member===member;
}

export function draftAccess(loaded,member,action){
  if(!loaded)return "wait";
  if(member)return "member";
  return action==="review"?"preview":"guest";
}
export function canSendReview(review,member,edition,trial){
  return !!member&&!trial&&review?.member===member&&!!edition&&review.edition===edition;
}

// List changes must never load a draft or replay a profile deep link.
export function watchWritten(target,member,edition,refresh){
  if(!member||!edition)return ()=>{};
  const start=prefix(member,edition);
  function changed(event){
    if(event.type==="pageshow"){
      if(event.persisted)refresh();
    }else if(event.storageArea===target.localStorage&&(event.key===null||event.key?.startsWith(start))){
      refresh();
    }
  }
  target.addEventListener("pageshow",changed);
  target.addEventListener("storage",changed);
  return ()=>{
    target.removeEventListener("pageshow",changed);
    target.removeEventListener("storage",changed);
  };
}
