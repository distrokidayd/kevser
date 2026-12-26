import {readingTranslation} from "./languagePreferences.mjs";
export function languageCode(label,names){
 const text=typeof label==="string"?label.trim():"";
 if(!text)return null;
 if(text==="Malay")return "ms";
 const lower=text.toLowerCase();
 if(Object.hasOwn(names,lower))return lower;
 return Object.keys(names).find(code=>names[code]===text)||null;
}
export function readingPlan(row,target,names){
 const source=languageCode(row.source_language,names);
 const to=languageCode(target,names);
 const eligible=!!row.id&&row.type==="commentary"&&(!row.status||row.status==="active")&&!!row.content?.trim();
 return {source,to,lookup:eligible&&!!to&&source!==to};
}
export function readingAliases(target,names){
 const code=languageCode(target,names);
 if(!code||!Object.hasOwn(names,code))return [];
 return [...new Set([code,code.toUpperCase(),names[code],...(code==="ms"?["Malay"]:[])])];
}

export function savedReading(rows,contribution,target,names){
 if(!Array.isArray(rows)||!languageCode(target,names))return null;
 const valid=rows.filter(row=>verifiedReading(row,contribution,target,names));
 if(!valid.length||valid.some(row=>row.translated_content!==valid[0].translated_content))return null;
 return {...valid[0],target_language:target};
}

export function verifiedReading(row,contribution,target,names={}){
 if(!row||row.original_content!==contribution.content)return null;
 const source=value=>languageCode(value,names)||value?.trim().toLowerCase()||"auto";
 if(row.source_language&&source(row.source_language)!==source(contribution.source_language))return null;
 const code=languageCode(target,names);
 if(code&&languageCode(row.target_language,names)===code)
   return readingTranslation(row,contribution.id,row.target_language);
 return readingTranslation(row,contribution.id,target);
}
export function sourceLabel(code){
 if(!code)return "Kaynak dil belirtilmedi";
 const labels={tr:"Türkçeden",en:"İngilizceden",de:"Almancadan",fr:"Fransızcadan",ar:"Arapçadan",fa:"Farsçadan"};
 if(Object.hasOwn(labels,code))return labels[code]+" çevrildi";
 return "Kaynak dil · "+new Intl.DisplayNames(["tr"],{type:"language"}).of(code);
}

export function translationCreationEnabled(environment){
 return environment==="production";
}
export function readingActions(allowCreation,trial){
 return allowCreation===true&&!trial?["get","create"]:["get"];
}

// A reply translation describes only its body, never its title, media or other replies.
export function replyReading(reply,contributionId,target,names){
 const source=languageCode(reply?.language,names),to=languageCode(target,names);
 const original={source,to,text:null};
 if(!source||!to||source===to||!contributionId||!reply?.id||reply.status!=="active"||
    reply.withdrawn||reply.media||typeof reply.content!=="string"||!reply.content.trim()||
    !Array.isArray(reply.readings))return original;
 const matches=reply.readings.filter(r=>r?.reply_id===reply.id&&r.contribution_id===contributionId&&
   r.root_reply_id===(reply.root_reply_id??null)&&r.original_content===reply.content&&
   languageCode(r.source_language,names)===source&&languageCode(r.target_language,names)===to&&
   typeof r.translated_content==="string"&&r.translated_content.trim());
 return matches.length===1?{source,to,text:matches[0].translated_content}:original;
}

// Input must already be projected by visibleThread. No provider or network access.
// The local cache receives only identifiers for the requested language.
export async function withReplyReadings(visible,target,names,readLocal){
 const to=languageCode(target,names);
 const pending=new Map();
 const copy=visible.map(thread=>{
   const contribution=thread.contribution_id;
   const rows=thread.discussion_replies||[];
   const roots=new Set(rows.filter(r=>!r.root_reply_id&&(r.status==="active"||r.withdrawn)).map(r=>r.id));
   const replies=rows.map(({readings,...row})=>{
     const source=languageCode(row.language,names);
     if(!to||!source||source===to||!contribution||!row.id||row.status!=="active"||
       row.media||row.withdrawn||typeof row.content!=="string"||!row.content.trim()||
       (row.root_reply_id&&!roots.has(row.root_reply_id)))return row;
     // Ambiguous identities cannot be attributed to a specific visible reply.
     pending.set(row.id,pending.has(row.id)?null:{row,contribution});
     return row;
   });
   return {...thread,discussion_replies:replies};
 });
 const ids=[...pending.keys()].filter(id=>pending.get(id));
 for(let start=0;start<ids.length;start+=75){
   const batch=ids.slice(start,start+75);
   const byId=new Map(batch.map(id=>[id,[]]));
   let records;
   try{records=await readLocal(batch,to,readingAliases(to,names))}catch{continue}
   if(!Array.isArray(records))continue;
   for(const item of records)byId.get(item?.reply_id)?.push(item);
   for(const [id,readings] of byId){
     const {row,contribution}=pending.get(id);
     const {source,text}=replyReading({...row,readings},contribution,to,names);
     if(text)row.readings=[{reply_id:id,contribution_id:contribution,root_reply_id:row.root_reply_id??null,
       original_content:row.content,source_language:source,target_language:to,translated_content:text}];
   }
 }
 return copy;
}

// Browser-side lookups only. No results or member data are cached.
export function cardLookupQueue(limit=4){
 if(!Number.isSafeInteger(limit)||limit<1)throw new RangeError("limit");
 let running=0;
 const waiting=new Set();
 function drain(){
   while(running<limit&&waiting.size){
     const next=waiting.values().next().value;
     waiting.delete(next);
     running++;
     next();
   }
 }
 return (signal,lookup)=>new Promise((resolve,reject)=>{
   if(signal.aborted)return resolve();
   function cancel(){waiting.delete(start);resolve()}
   function start(){
     signal.removeEventListener("abort",cancel);
     Promise.resolve().then(()=>signal.aborted?undefined:lookup())
       .then(resolve,reject).finally(()=>{running--;drain()});
   }
   signal.addEventListener("abort",cancel,{once:true});
   waiting.add(start);
   drain();
 });
}
