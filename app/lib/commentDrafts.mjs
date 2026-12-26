import {languageNames} from "./languageNames.mjs";
export const commentLanguages=Object.values(languageNames);
export const validCommentLanguage=value=>commentLanguages.includes(value);
const prefix=member=>"kevser:katki:v1:"+encodeURIComponent(member)+":";
export const kinds=["Yorum","Şerh","Tahlil","Makale"];
export const maxDraftBytes=128*1024;
export function commentFile(draft){
 if(!valid(draft)||(!draft.text.trim()&&!draft.passage))throw Error("Önce bir metin veya alıntı ekleyin.");
 const {edition,kind,text,passage}=draft;
 const data=JSON.stringify({format:"kevser-katki-1",edition,kind,text,language:draft.language,
   passage:passage?{edition,section:passage.section,quote:passage.quote}:null},null,2);
 if(new TextEncoder().encode(data).length>maxDraftBytes)throw Error("Taslak dosyası çok büyük.");
 return data;
}
export function readCommentFile(data,edition){
 let row;
 try{row=JSON.parse(data)}catch{}
 if(row?.format!=="kevser-katki-1"||typeof row.edition!=="string"||!valid(row))
   throw Error("Geçerli bir Kevser katkı taslağı seçin.");
 if(row.edition!==edition)throw Error("Bu dosya başka bir baskıya ait ("+row.edition+"). İlgili kitabı ve dili açın.");
 const {format,...draft}=JSON.parse(commentFile(row));
 return draft;
}
function valid(d){
 return /^\d+-[a-z]{2,3}(?:-[a-z0-9]{1,32})*$/.test(d?.edition)&&kinds.includes(d.kind)&&
   (d.language===undefined||validCommentLanguage(d.language))&&typeof d.text==="string"&&d.text.length<=5000&&
   (d.passage===null||d.passage?.edition===d.edition&&typeof d.passage.section==="string"&&
    typeof d.passage.quote==="string"&&d.passage.quote.length<=4000);
}
export function commentDrafts(storage,member,edition){
 if(!member)return [];
 const start=prefix(member),rows=[];
 for(let i=0;i<storage.length;i++){
   const key=storage.key(i);
   if(!key?.startsWith(start))continue;
   const version=key.slice(start.length);
   if(!/^[a-f0-9-]{36}$/.test(version))continue;
   const raw=storage.getItem(key);
   try{
     const d=JSON.parse(raw);
     if(valid(d)&&Number.isFinite(d.time)&&(!edition||d.edition===edition))rows.push({...d,version});
   }catch{}
 }
 return rows.sort((a,b)=>b.time-a.time);
}
export function saveComment(storage,member,{edition,kind,text,passage,language}){
 const draft={edition,kind,text,passage,language};
 if(!member||!valid(draft)||(!text.trim()&&!passage))throw Error("Invalid draft");
 const same=commentDrafts(storage,member,edition).find(row=>row.language===language&&row.text===text&&row.kind===kind&&
   row.passage?.quote===passage?.quote&&row.passage?.section===passage?.section);
 if(same)return same.version;
 const version=crypto.randomUUID();
 storage.setItem(prefix(member)+version,JSON.stringify({...draft,time:Date.now()}));
 return version;
}
export function removeComment(storage,member,edition,version){
 if(commentDrafts(storage,member,edition).some(row=>row.version===version))storage.removeItem(prefix(member)+version);
}
export function commentIndex(storage,member,catalog){
 const books=new Map(catalog.map(b=>[b.id,b]));
 return commentDrafts(storage,member).flatMap(d=>{
   const [id,language]=d.edition.split("-");
   return books.has(id)?[{...books.get(id),edition:d.edition,language,version:d.version,time:d.time,kind:d.kind,
     section:d.passage?.section||d.text.slice(0,55)}]:[];
 });
}

export function exportCommentVersion(storage,member,edition,version){
 if(!member||typeof version!=="string"||!/^[a-f0-9-]{36}$/.test(version))
   throw Error("Üye veya sürüm bilgisi eksik.");
 const saved=JSON.parse(storage.getItem(prefix(member)+version)??"null");
 if(!Number.isFinite(saved?.time)||saved.edition!==edition)
   throw Error("Bu baskıda kayıtlı sürüm bulunamadı.");
 return commentFile(saved);
}

export function quickCommentScope({isLoaded,userId,sessionId,editionKey,bookSlug,trialVotes,sample}){
 if(!isLoaded||!!userId!==!!sessionId||!editionKey||!bookSlug)return null;
 return JSON.stringify([userId||null,sessionId||null,editionKey,bookSlug,!!trialVotes,!!sample]);
}
