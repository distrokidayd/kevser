export const publishers=[{id:"kevser",name:"Kevser Yayın Evi"}];
export const artwork=["1497","246","ruzgarin-defteri","1000","45159","kiyida-bir-ev","128","1656","sessiz-haritalar","16949","1974","gecenin-esigi","45158","13060","1657","1658","1600","1642","8438","2412","2680","45109","1232","871"];
const translators={"246":"Edward Fitzgerald","1232":"W. K. Marriott","1497":"B. Jowett","1600":"B. Jowett","1642":"Benjamin Jowett","1656":"Benjamin Jowett","1657":"Benjamin Jowett","1658":"Benjamin Jowett","1974":"S. H. Butcher","2412":"E. M. Edghill","45109":"T. W. Higginson","871":"Hastings Crossley"};
export function editionTranslator(edition){
 if(edition?.is_original!==false||edition.language!=="en"||edition.id!==edition.work_id+"-en"||!Object.hasOwn(translators,edition.work_id))return null;
 return translators[edition.work_id];
}
export function credit(id,edition){
 if(edition.is_original)return "Özgün metin";
 const name=editionTranslator({...edition,work_id:id});
 if(name)return "Çev. "+name;
 return "Çeviri · "+edition.language.toUpperCase();
}
export function figures(stats){
 return stats??{number:1,count:null};
}
export function inScope(books,publisher){
 return books.filter(b=>b.type!=="suhuf"&&(publisher==="platform"||b.publisher===publisher));
}
const fold=s=>s.toLocaleLowerCase("tr").normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ı","i").replace(/[’']/g,"").trim();
function rank(text,q){
 const v=fold(text);
 return v.startsWith(q)?0:v.includes(" "+q)?1:2;
}
export function suggestions(books,query){
 const q=fold(query);
 if(!q)return [];
 const options=new Map();
 for(const b of books)for(const field of ["title","author"]){
   const name=b[field],key=field==="title"?b.publisher+":"+b.id:"author:"+name;
   const priority=rank(name,q);
   if(priority===2||options.has(key))continue;
   options.set(key,{name,field,key,priority,id:b.id,subtitle:field==="title"?b.author:"Yazar"});
 }
 return [...options.values()].sort((a,b)=>a.priority-b.priority||a.name.localeCompare(b.name,"tr")).slice(0,9);
}
export function filterShelf(books,{language="",number="",query="",choice,sort="print"}={}){
 const q=fold(query);
 const matches=books.filter(b=>
   (!number||b.number===Number(number))&&(!language||b.versions.some(v=>v.language===language))&&
   (choice?choice.field==="author"?b.author===choice.name:b.publisher+":"+b.id===choice.key:
    !q||[b.title,b.author].some(t=>rank(t,q)<2)));
 const alpha=(a,b)=>a.title.localeCompare(b.title,"tr");
 const compare={
   print:(a,b)=>b.number-a.number||(b.count??-1)-(a.count??-1)||alpha(a,b),
   az:alpha,za:(a,b)=>alpha(b,a),
   newest:(a,b)=>b.date-a.date||alpha(a,b),oldest:(a,b)=>a.date-b.date||alpha(a,b)
 };
 return matches.sort(compare[sort]||compare.print);
}
export function coverVersions(book,language){
 return book.versions.filter(v=>!language||v.language===language).sort((a,b)=>
   Number(!!b.original)-Number(!!a.original)||
   Number(b.id===book.id+"-"+b.language)-Number(a.id===book.id+"-"+a.language));
}
export function selectedVersion(book,language,href){
 const rows=coverVersions(book,language);
 return rows.find(v=>href&&v.href===href)||rows[0]||coverVersions(book,"")[0];
}
export function openCover(pointer,detail){
 return detail===0||detail>=2||pointer==="touch"||pointer==="pen";
}
