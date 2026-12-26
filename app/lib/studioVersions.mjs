import {newestStudioFirst} from "./studioDrafts.mjs";
function fold(text){
 return text.toLocaleLowerCase("tr").normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ı","i");
}

export function studioVersions(rows,query,scope,edition,limit=10){
 const terms=fold(query).trim().split(/\s+/);
 const latest=new Map();
 for(const row of rows){
   const saved=latest.get(row.edition);
   if(!saved || newestStudioFirst(row,saved)<0)latest.set(row.edition,row);
 }
 const matches=rows.filter(row=>{
   if(scope==="current" && row.edition!==edition)return false;
   if(scope==="latest" && latest.get(row.edition)!==row)return false;
   const text=fold([row.title,row.filename,row.edition].join(" "));
   return terms.every(term=>text.includes(term));
 });
 return {count:matches.length,visible:matches.slice(0,limit),latest};
}

// Re-read metadata only. A newer tab must never replace an open manuscript.
export function watchStudioVersions(events,read,opened,receive,fail){
 let generation=0;
 async function sync(){
   const request=++generation,version=opened.current;
   try{
     const snapshot=await read();
     const rows=Array.isArray(snapshot)?snapshot:snapshot.rows;
     if(request!==generation)return;
     const missing=!!version&&version===opened.current&&!rows.some(row=>row.version===version);
     receive(rows,missing,snapshot.skipped||0);
   }catch{if(request===generation)fail()}
 }
 events.addEventListener("focus",sync);
 sync();
 return ()=>{generation++;events.removeEventListener("focus",sync)};
}
