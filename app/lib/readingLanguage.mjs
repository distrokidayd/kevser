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
export function verifiedReading(row,contribution,target){
 if(!row||row.original_content!==contribution.content)return null;
 return readingTranslation(row,contribution.id,target);
}
export function sourceLabel(code){
 if(!code)return "Kaynak dil belirtilmedi";
 const labels={tr:"Türkçeden",en:"İngilizceden",de:"Almancadan",fr:"Fransızcadan",ar:"Arapçadan",fa:"Farsçadan"};
 if(Object.hasOwn(labels,code))return labels[code]+" çevrildi";
 return "Kaynak dil · "+new Intl.DisplayNames(["tr"],{type:"language"}).of(code);
}
