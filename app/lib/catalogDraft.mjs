export function catalogRows(editions,books,samples){
 const rows=[];
 for(const e of editions){
   const book=books.find(b=>b.id===e.work_id);
   if(!book)continue;
   rows.push({...e,title:book.title,author:book.author,
     index:({"1497":4,"246":1,"1000":0,"16949":2})[book.id]??books.indexOf(book)});
 }
 samples.forEach(([title,author,,price,,,,,slug],index)=>rows.push({
   id:"popular-"+slug+"-tr",title,author,language:"tr",price_kurus:price*100,sample:true,index
 }));
 return rows.sort((a,b)=>a.title.localeCompare(b.title,"tr")||Number(!!b.is_original)-Number(!!a.is_original));
}
export function editablePrice(row){
 return !!row.sample||(!row.is_original&&row.source_kind==="private");
}
export function amount(row,input){
 const s=String(input).trim();
 if(!/^\d{1,8}([.,]\d{1,2})?$/.test(s))return null;
 const [lira,fraction=""]=s.split(/[.,]/);
 const value=Number(lira)*100+Number(fraction.padEnd(2,"0"));
 if(value>2147483647||(!editablePrice(row)&&value!==0))return null;
 return value;
}
export function draftKey(member,row){
 if(!member||!row.id)throw Error("Baskı ve üye gerekli.");
 return JSON.stringify([member,row.sample?"sample":"classic",row.id]);
}
export function checkDraft(row,draft){
 if(!Number.isSafeInteger(draft?.price)||draft.price<0||draft.price>2147483647||
   (!editablePrice(row)&&draft.price!==0))throw Error("Geçersiz fiyat.");
 const file=draft.file;
 if(file!==null&&(!(file instanceof Blob)||!file.size||!["image/jpeg","image/png","image/webp"].includes(file.type)))
   throw Error("Kapak için JPEG, PNG veya WebP seçin.");
 return {price:draft.price,file};
}
export async function catalogDraft(member,row,value){
 const key=draftKey(member,row);
 const checked=value==null?value:checkDraft(row,value);
 const db=await new Promise((resolve,reject)=>{
   const open=indexedDB.open("kevser-catalog-preview",1);
   open.onupgradeneeded=()=>open.result.createObjectStore("drafts");
   open.onsuccess=()=>resolve(open.result);
   open.onerror=()=>reject(open.error);
 });
 try{
   const result=await new Promise((resolve,reject)=>{
     const tx=db.transaction("drafts",value===undefined?"readonly":"readwrite");
     const store=tx.objectStore("drafts");
     const req=value===undefined?store.get(key):value===null?store.delete(key):store.put(checked,key);
     tx.oncomplete=()=>resolve(req.result);
     tx.onabort=()=>reject(tx.error||Error("storage"));
   });
   return value===undefined&&result?checkDraft(row,result):checked;
 }finally{db.close()}
}
