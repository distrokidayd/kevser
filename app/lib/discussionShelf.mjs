export const publishers=[{id:"kevser",name:"Kevser Yayın Evi"}];
export const artwork=["1497","246","ruzgarin-defteri","1000","45159","kiyida-bir-ev","128","1656","sessiz-haritalar","16949","1974","gecenin-esigi","45158","13060","1657","1658","1600","1642","8438","2412","2680","45109","1232","871"];
const translators={"246":"Edward Fitzgerald","1232":"W. K. Marriott","1497":"B. Jowett","1600":"B. Jowett","1642":"Benjamin Jowett","1656":"Benjamin Jowett","1657":"Benjamin Jowett","1658":"Benjamin Jowett","1974":"S. H. Butcher","2412":"E. M. Edghill","45109":"T. W. Higginson","871":"Hastings Crossley"};
export function credit(id,edition){
 if(edition.is_original)return "Özgün metin";
 if(edition.language==="en"&&translators[id])return "Çev. "+translators[id];
 return "Çeviri · "+edition.language.toUpperCase();
}
export function figures(index,stats,preview){
 if(stats)return {...stats,demo:false};
 if(!preview||index<0)return {number:1,count:null,demo:false};
 return {number:[7,6,1,5,4,1,6,4,1,2,3,1,2,1,3,2,4,1,2,3,5,2,3,1][index],
   count:[152,142,28,112,88,19,125,76,12,22,53,9,21,5,48,23,71,7,35,51,100,18,44,2][index],demo:true};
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
export function selectedVersion(book,language){
 return book.versions.find(v=>v.language===language)||book.versions.find(v=>v.original)||book.versions[0];
}
export function openCover(pointer,detail){
 return detail===0||detail>=2||pointer==="touch"||pointer==="pen";
}