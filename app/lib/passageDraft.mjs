export const passageKey="kevser:okur:alinti";
export const translationKey="kevser:okur:ceviri";
export function translationStart(saved,passage){
  if(!passage?.quote?.trim())return {draft:saved};
  if(saved.section===passage.section && saved.source===passage.quote)return {draft:saved};
  const incoming={section:passage.section,source:passage.quote,language:saved.language||"Türkçe",translation:""};
  if(saved.section||saved.source||saved.translation)return {draft:saved,incoming};
  return {draft:incoming};
}
export function makePassage(book,page,index,selection,translate=false){
  const quote=selection.trim();
  if(translate && (!quote || quote.length>12000))throw RangeError("Çeviri için 1 ile 12.000 karakter arasında metin seçin.");
  if(!translate && quote.length>4000)throw RangeError("Alıntıyı 4.000 karaktere kadar kısaltın. Kendi katkınız için de yer kalmalı.");
  return {edition:book.editionId||book.id+"-"+book.language,section:(index+1)+". bölüm · "+page.title,quote};
}
export function takePassage(storage,edition,key=passageKey){
  const item=JSON.parse(storage.getItem(key));
  if(!item || item.edition!==edition || typeof item.section!=="string" || typeof item.quote!=="string")return null;
  storage.removeItem(key);
  return item;
}
export function contributionText(passage,kind,text){
  if(!passage)return text;
  const quote=passage.quote.trim();
  return [kind+" · "+passage.section.trim()+" ("+(passage.edition.split("-")[1]||"").toUpperCase()+")",
    ...(quote?["“"+quote+"”"]:[]),text].join("\n\n");
}

export function catalogReaderBook(catalog,sourceId,edition){
 const source=catalog.find(book=>book.id===sourceId);
 if(!source||edition?.source_kind!=="catalog"||edition.price_kurus!==0||
    edition.source_ref!==sourceId||edition.language!==source.language||
    !catalog.some(book=>book.id===edition.work_id)||!edition.id)return null;
 return {...source,workId:edition.work_id,editionId:edition.id};
}

export function selectionSlot(edition,translate,member,session){
 const kind=translate?translationKey:passageKey;
 return kind+":v2:"+JSON.stringify([edition,member||null,session||null]);
}

export function readingPositionKey(book,member){
 const key=book.editionId&&book.editionId!==book.id+"-"+book.language?book.editionId:book.id;
 return member?"kevser-sayfa-v2:"+JSON.stringify([member,key]):"kevser-sayfa-"+key;
}
