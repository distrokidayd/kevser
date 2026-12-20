// Older shared records have no owner. Never assign them to the next reader.
export function popularScope(member){
 return member?"member:"+encodeURIComponent(member):"guest";
}
export const shelfKey=member=>"kevser:demo:popular:v2:"+popularScope(member);

export function renderPopular(html,samples,member){
 const key=JSON.stringify(shelfKey(member));
 return html.replace('/*SHELF*/"kevser:demo:popular:v2:guest"',()=>key)
   .replace("/*SAMPLES*/[]",()=>JSON.stringify(samples).replaceAll("<","\\u003c"));
}

export const popularHref=row=>"/tr/books/"+row[7]+"/"+row[8]+"/"+(row[9]||"tr");
export const sampleTextKey=row=>!row[9]||row[9]==="tr"?row[8]:row[8]+":"+row[9];

// Preserve the original Turkish demo shelf only where a title is unambiguous.
function storageId(samples,row){
 return (!row[9]||row[9]==="tr")&&samples.filter(r=>r[0]===row[0]&&(!r[9]||r[9]==="tr")).length===1
   ?row[0]:popularHref(row);
}
export function readPopular(storage,samples,member){
 const saved=JSON.parse(storage.getItem(shelfKey(member))||"[]");
 if(!Array.isArray(saved))throw Error("Invalid shelf");
 const selected=new Set(saved);
 return samples.filter(row=>selected.has(storageId(samples,row))).map(row=>{
   const [title,author,type,price,color]=row;
   return {title,author,type,price,color,language:row[9]||"tr",href:popularHref(row),textKey:sampleTextKey(row)};
 });
}

export function changePopular(storage,samples,selection,add,member){
 const current=new Set(readPopular(storage,samples,member).map(book=>book.href));
 const row=samples.find(item=>popularHref(item)===selection||storageId(samples,item)===selection);
 if(!row)throw Error("Unknown sample");
 if(add)current.add(popularHref(row));else current.delete(popularHref(row));
 storage.setItem(shelfKey(member),JSON.stringify(samples.filter(r=>current.has(popularHref(r))).map(r=>storageId(samples,r))));
 return readPopular(storage,samples,member);
}

export function popularEdition(row,samples){
 const language=row[9]||"tr",slug=row[8];
 const shared=samples.some(r=>r[8]===slug&&(r[9]||"tr")===language&&r[7]!==row[7]);
 const key=shared?row[7]+"--"+slug:slug;
 return {id:"popular-"+key+"-"+language,language,href:popularHref(row)};
}
