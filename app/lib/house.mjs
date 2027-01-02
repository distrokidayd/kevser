import {languageNames} from "./languageNames.mjs";
export const themes={sea:"#104945",ink:"#132e49",wine:"#70283a"};
export const blank={name:"",about:"",theme:"sea",books:[]};
function field(v,n,required=false){
 if(typeof v!=="string"||v.length>n||(required&&!v.trim()))throw Error("Alanları kontrol edin.");
 return v.trim();
}
export function cleanHouse(input){
 const name=field(input.name,70,true);
 if(!Object.hasOwn(themes,input.theme)||!Array.isArray(input.books)||input.books.length>250)throw Error();
 const ids=new Set();
 const books=input.books.map(b=>{
  if(typeof b.id!=="string"||!/^[a-f0-9]{32}$/.test(b.id)||ids.has(b.id)||!Object.hasOwn(languageNames,b.language)||!Number.isInteger(b.number)||b.number<1||b.number>999)throw Error();
  ids.add(b.id);
  return {id:b.id,title:field(b.title,100,true),author:field(b.author,80,true),language:b.language,number:b.number,translator:field(b.translator,80),genre:field(b.genre,40),visible:b.visible===true};
 });
 return {name,theme:input.theme,about:field(input.about,1200),books};
}
export function publishHouse(draft){
 return {...draft,books:draft.books.filter(b=>b.visible)};
}

export function housePatch(input,revision,action){
 if(action==="hide"){
  if(!revision)throw Error("Kayıt bulunamadı.");
  return {live:null,revision:revision+1};
 }
 const draft=cleanHouse(input);
 const patch={draft,revision:revision+1};
 if(action==="publish")patch.live=publishHouse(draft);
 return patch;
}

// Keep publisher identifiers within a short query string and bound concurrent reads.
export async function publisherShelf(books,readStats){
 const rows=books.slice();
 let next=0;
 const size=25;
 async function worker(){
  while(next<books.length){
   const start=next;
   next+=size;
   const batch=books.slice(start,next);
   let stats;
   try{stats=await readStats(batch.map(b=>b.id))}catch{continue}
   batch.forEach((book,index)=>{
    const values=stats.get(book.id);
    if(values)rows[start+index]={...book,...values,number:Math.max(book.number,values.number||1)};
   });
  }
 }
 await Promise.all(Array.from({length:Math.min(4,Math.ceil(books.length/size))},worker));
 return rows;
}
export function houseBooks(h,lang){
 return h.books.map((b,i)=>{
  const id="pub-"+h.id+"-"+b.id;
  return {id,title:b.title,author:b.author,publisher:h.id,type:"publisher",art:i%24,number:b.number,count:0,date:0,
   versions:[{id,language:b.language,original:!b.translator,credit:b.translator?"Çev. "+b.translator:"Özgün metin",href:"/"+lang+"/publishers/"+h.id+"/"+b.id}]};
 });
}
