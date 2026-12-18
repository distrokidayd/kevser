const fold=value=>value.toLocaleLowerCase("tr").normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ı","i").replace(/[’']/g,"");

export function selectLanguage(current,code,multiple){
 if(code==="all"||!multiple)return [code];
 const next=current.filter(v=>v!=="all"&&v!==code);
 if(!current.includes(code))next.push(code);
 return next.length?next:["all"];
}

export function searchPopular(samples,filters,genre,query,sort){
 const terms=fold(query).trim().split(/\s+/);
 const results=samples.filter(([title,author,type,,,,,,,language="tr"])=>
   (filters.includes("all")||filters.includes(language))&&(genre==="Tümü"||genre===type)&&
   terms.every(term=>fold(title+" "+author).includes(term)));
 const key=sort==="title"?0:sort==="author"?1:-1;
 if(key>=0)results.sort((a,b)=>a[key].localeCompare(b[key],"tr"));
 return results;
}

export function searchClassics(books,editions,{workId,initial,filter="original",query="",sort="title"}={}){
 const filters=Array.isArray(filter)?filter:[filter];
 const byWork=new Map();
 for(const ed of editions){
   if(!byWork.has(ed.work_id))byWork.set(ed.work_id,[]);
   byWork.get(ed.work_id).push(ed);
 }
 const terms=fold(query).trim().split(/\s+/);
 const suggestions=new Set(),visible=[];
 let hidden=0;
 for(const book of books){
   const versions=byWork.get(book.id);
   if(!versions||(workId&&workId!==book.id))continue;
   suggestions.add(book.title);suggestions.add(book.author);
   const text=fold([book.title,book.author,book.original].join(" "));
   if(!terms.every(term=>text.includes(term)))continue;
   const original=versions.find(e=>e.is_original);
   const current=workId?(versions.find(e=>e.id===initial)||original||versions[0]):
     filters.map(code=>code==="all"?(original||versions[0]):code==="original"?original:versions.find(e=>e.language===code)).find(Boolean);
   if(current)visible.push({book,versions,current});
   else hidden++;
 }
 visible.sort((a,b)=>a.book[sort].localeCompare(b.book[sort],"tr"));
 return {visible,hidden,suggestions:[...suggestions].sort((a,b)=>a.localeCompare(b,"tr"))};
}
