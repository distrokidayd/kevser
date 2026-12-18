import {popularScope} from "./popularLibrary.mjs";
import {kinds} from "./commentDrafts.mjs";

export function sampleKeyFor(sample,member,translation){
  return "kevser:demo:contributions:v1:"+JSON.stringify([
    popularScope(member),sample[7],sample[8],sample[9]||"tr",translation?"translations":"comments"
  ]);
}
function valid(row){
  return row && typeof row.text==="string" && row.text.trim() && row.text.length<=5000 &&
    typeof row.kind==="string" && row.kind.trim() && row.kind.length<=60 &&
    typeof row.section==="string" && row.section.length<=100 && Number.isSafeInteger(row.time);
}
export function readEntries(storage,key){
  const rows=JSON.parse(storage.getItem(key)??"[]");
  if(!Array.isArray(rows)||!rows.every(valid))throw Error("Geçersiz kayıt");
  return rows;
}
export function addEntry(storage,key,{text,section,kind},translation){
  const row={text:text.trim(),section:section.trim(),kind:kind.trim(),time:Date.now()};
  if(!valid(row)||(!translation&&!kinds.includes(row.kind)))throw Error("Geçersiz katkı");
  const next=[row,...readEntries(storage,key)];
  storage.setItem(key,JSON.stringify(next));
  return next;
}
