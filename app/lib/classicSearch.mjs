const fold=value=>value.toLocaleLowerCase("tr").normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ı","i").replace(/[’']/g,"");

export function searchClassics(books,editions,{workId,initial,filter="original",query="",sort="title"}={}){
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
     filter==="all"?(original||versions[0]):filter==="original"?original:versions.find(e=>e.language===filter);
   if(current)visible.push({book,versions,current});
   else hidden++;
 }
 visible.sort((a,b)=>a.book[sort].localeCompare(b.book[sort],"tr"));
 return {visible,hidden,suggestions:[...suggestions].sort((a,b)=>a.localeCompare(b,"tr"))};
}
