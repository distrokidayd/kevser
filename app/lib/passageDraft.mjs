export const passageKey="kevser:okur:alinti";
export function makePassage(book,page,index,selection){
  const quote=selection.trim();
  if(quote.length>4000)throw Error("Alıntıyı 4.000 karaktere kadar kısaltın. Kendi katkınız için de yer kalmalı.");
  return {edition:book.id+"-"+book.language,section:(index+1)+". bölüm · "+page.title,quote};
}
export function takePassage(storage,edition){
  const item=JSON.parse(storage.getItem(passageKey));
  if(!item || item.edition!==edition || typeof item.section!=="string" || typeof item.quote!=="string")return null;
  storage.removeItem(passageKey);
  return item;
}
export function contributionText(passage,kind,text){
  if(!passage)return text;
  const quote=passage.quote.trim();
  return [kind+" · "+passage.section.trim()+" ("+passage.edition.split("-").at(-1).toUpperCase()+")",
    ...(quote?["“"+quote+"”"]:[]),text].join("\n\n");
}
