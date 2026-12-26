import {popularScope} from "./popularLibrary.mjs";
import {kinds} from "./commentDrafts.mjs";

export function sampleKeyFor(sample,member,translation){
  return "kevser:demo:contributions:v1:"+JSON.stringify([
    popularScope(member),sample[7],sample[8],sample[9]||"tr",translation?"translations":"comments"
  ]);
}
// Keep the two unsaved editors independent of the currently visible tab.
export function sampleEditorKey(sample,scope,translation){
  return JSON.stringify([scope.sessionId,scope.isLoaded,scope.editionKey,sampleKeyFor(sample,scope.userId,translation)]);
}
function valid(row){
  return row && typeof row.text==="string" && row.text.trim() &&
    (row.title===undefined||typeof row.title==="string"&&row.title.length<=60) &&
    (row.summary===undefined||typeof row.summary==="string"&&row.summary.length<=140) &&
    typeof row.kind==="string" && row.kind.trim() && row.kind.length<=60 &&
    typeof row.section==="string" && row.section.length<=100 && Number.isSafeInteger(row.time);
}
export function readEntries(storage,key){
  const rows=JSON.parse(storage.getItem(key)??"[]");
  if(!Array.isArray(rows)||!rows.every(valid))throw Error("Geçersiz kayıt");
  return rows;
}
export function addEntry(storage,key,{text,section,kind,title="",summary=""},translation){
  const row={title:title.trim(),summary:summary.trim(),text:text.trim(),section:section.trim(),kind:kind.trim(),time:Date.now()};
  if(!valid(row)||(!translation&&!kinds.includes(row.kind)))throw Error("Geçersiz katkı");
  const next=[row,...readEntries(storage,key)];
  storage.setItem(key,JSON.stringify(next));
  return next;
}

export function sampleCard(row,origin){
  return {id:"demo-"+row.time,created_at:row.time,user_id:"Siz",type:"commentary",category:row.kind,
    content:row.text,title:row.title||"",summary:row.summary||"",origin,
    section:row.section?{scope:"other",label:row.section}:{scope:"all"}};
}
