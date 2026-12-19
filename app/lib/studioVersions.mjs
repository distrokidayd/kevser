function fold(text){
 return text.toLocaleLowerCase("tr").normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ı","i");
}

export function studioVersions(rows,query,scope,edition,limit=10){
 const terms=fold(query).trim().split(/\s+/);
 const latest=new Map();
 for(const row of rows){
   const saved=latest.get(row.edition);
   if(!saved || saved.time<row.time)latest.set(row.edition,row);
 }
 const matches=rows.filter(row=>{
   if(scope==="current" && row.edition!==edition)return false;
   if(scope==="latest" && latest.get(row.edition)!==row)return false;
   const text=fold([row.title,row.filename,row.edition].join(" "));
   return terms.every(term=>text.includes(term));
 });
 return {count:matches.length,visible:matches.slice(0,limit),latest};
}
