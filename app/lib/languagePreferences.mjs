export function languagePreferences(body,names,menus){
  const native=body?.nativeLanguage,site=body?.siteLanguage??native;
  const known=body?.knownLanguages??[];
  if(!names.includes(native)||!menus.includes(site)||!Array.isArray(known)||
     known.some(name=>!names.includes(name)))return null;
  return {native_language:native,site_language:site,
    known_languages:[...new Set(known.filter(name=>name!==native))]};
}
const key=id=>"kevser:languages:trial:"+encodeURIComponent(id);
export function readingTranslation(row,id,language){
 if(row?.contribution_id!==id||row?.target_language!==language||
    typeof row.translated_content!=="string"||!row.translated_content.trim())return null;
 return row.translated_content;
}
export function trialLanguages(storage,id,names,menus){
 if(!id)return null;
 try{return languagePreferences(JSON.parse(storage.getItem(key(id))),names,menus)}
 catch{return null}
}
export function saveTrialLanguages(storage,id,form,names,menus){
 const clean=languagePreferences(form,names,menus);
 if(!id||!clean)throw Error("Geçersiz dil seçimi");
 storage.setItem(key(id),JSON.stringify({nativeLanguage:clean.native_language,
   knownLanguages:clean.known_languages,siteLanguage:clean.site_language}));
 return clean;
}

export function languageReader(read,apply){
 let closed=false,current;
 return {
   close(){closed=true;current?.abort()},
   async reload(){
     if(closed)return;
     current?.abort();
     const ctrl=current=new AbortController();
     let data;
     try{data=await read(ctrl.signal)}catch{}
     if(ctrl.signal.aborted)return;
     apply({siteLanguage:data?.siteLanguage||"Türkçe",
       readingLanguage:data?.nativeLanguage||data?.siteLanguage||"Türkçe"});
   }
 };
}

// Stored profiles can contain language codes or the labels used by older menus.
export function profileLanguages(profile,labels,menus){
 const canonical=value=>{
   if(typeof value!=="string")return "";
   const name=value.trim(),code=name.toLowerCase();
   if(name==="Malay"&&labels.ms)return labels.ms;
   if(Object.hasOwn(labels,code))return labels[code];
   return menus.includes(name)||Object.values(labels).includes(name)?name:"";
 };
 const nativeLanguage=canonical(profile?.native_language);
 const menu=value=>value&&menus.find(label=>canonical(label)===value);
 const siteLanguage=menu(canonical(profile?.site_language))||menu(nativeLanguage)||"Türkçe";
 const known=Array.isArray(profile?.known_languages)?profile.known_languages:[];
 const knownLanguages=[...new Set(known.map(canonical).filter(n=>n&&n!==nativeLanguage))];
 return {nativeLanguage,siteLanguage,knownLanguages};
}
