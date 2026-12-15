export function languagePreferences(body,names,menus){
  const native=body?.nativeLanguage,site=body?.siteLanguage??native;
  const known=body?.knownLanguages??[];
  if(!names.includes(native)||!menus.includes(site)||!Array.isArray(known)||
     known.some(name=>!names.includes(name)))return null;
  return {native_language:native,site_language:site,
    known_languages:[...new Set(known.filter(name=>name!==native))]};
}
