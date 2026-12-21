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
export function verifiedReading(row,contribution,target,names={}){
 if(!row||row.original_content!==contribution.content)return null;
 const source=value=>languageCode(value,names)||value?.trim().toLowerCase()||"auto";
 if(row.source_language&&source(row.source_language)!==source(contribution.source_language))return null;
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
