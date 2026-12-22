// A language is a display attribute, never the key for a linked contribution.
export function editionChoices(editions,current,names){
 const source=editions?.find(item=>String(item.id)===String(current));
 const choices=new Map();
 if(!source||source.work_id==null)return choices;
 for(const item of editions){
   if(item.work_id!==source.work_id||!item.id||item===source||String(item.id)===String(current))continue;
   const label=names[item.language]||item.language;
   const kind=item.is_original?"Özgün baskı":"Çeviri";
   choices.set(String(item.id),[label,kind,item.translator,String(item.id)].filter(Boolean).join(" · "));
 }
 return choices;
}
