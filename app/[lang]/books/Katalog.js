"use client";
import {useRef,useState,useEffect} from "react";
import {useAuth} from "@clerk/nextjs";
import {popularEdition} from "../../lib/popularLibrary.mjs";
import samples from "../../lib/popularSamples.json";
import {readEntries,sampleKeyFor} from "../../lib/sampleContributions.mjs";
import {languageNames} from "../../lib/classicLabels";
import {publishers,inScope,filterShelf,coverVersions,selectedVersion,suggestions,openCover} from "../../lib/discussionShelf.mjs";
import s from "./serh.module.css";

const palette=["07343b","681928","fff0cf","221d1c","112e5a","ffdfb3","142953","efe2c3","184340","f7e8cc","712720","352437","f6e6bc","0c4841","1c3360","f9e7c0","251d19","542c3b","163827","f3cea2","182e48","e9edd7","501526","171819"];
const shapes=[0,3,2,1,4,5,4,0,2,5,3,1,3,1,5,4,0,2,1,5,3,0,2,4];
function Cover({book,language}){
 const pointer=useRef("");
 const [choice,setChoice]=useState("");
 const versions=coverVersions(book,language);
 const v=selectedVersion(book,language,choice);
 const caption=row=>(languageNames[row.language]||row.language)+" · "+row.credit+
   (versions.some(other=>other.href!==row.href&&other.language===row.language)?" · "+row.id:"");
 const i=Math.max(0,book.art),color=palette[i],shape=shapes[i];
 const label=book.title+" · "+book.author+" · "+caption(v);
 return <div style={{minWidth:0}}><a href={v.href} aria-label={label} title={label} draggable={false}
   onPointerDown={e=>{pointer.current=e.pointerType}}
   onClick={e=>{
     const device=e.nativeEvent.pointerType||pointer.current;
     if(!openCover(device,e.detail))e.preventDefault();
   }}
   className={s.cover} data-shape={shape}
   style={{"--paint":"#"+color,"--text":/^[fe]/.test(color)?"#29231b":"#fff1cc",
   "--atlas":"url(/kevser/serh-"+(i<12?"a":"b")+".jpg)",
   "--x":(.15+(i%6)*19.94)+"%","--y":(i%12<6?19:81)+"%"}}>
    <div className={s.names}><i>{book.author}</i><h2 className={book.title.length>13?s.long:undefined}>{book.title}</h2></div>
    <div className={s.pic} aria-hidden="true"/>
    <div className={s.meta}><span>{v.credit}</span>
     <b>{book.number}. Baskı{book.count!=null&&"　·　"+book.count+" yorum"}</b>
    </div>
 </a>
 {versions.length>1&&<select aria-label={book.title+" için baskı seç"} value={v.href}
   title={caption(v)} onChange={e=>setChoice(e.target.value)}
   style={{width:"100%",marginTop:12,padding:"8px 5px",border:"1px solid #bdaa87",borderRadius:6,color:"#163b38",background:"#fffcf5",fontSize:14}}>
   {versions.map(row=><option key={row.href} value={row.href}>{caption(row)}</option>)}
 </select>}
 </div>;
}

export default function Katalog({books,lang,houses=[],initial,unavailable}){
 const tabs=[...publishers,...houses];
 const fallbackScope = initial || houses.length ? "platform" : "kevser";
 const [scope,setScope]=useState(tabs.some(t=>t.id===initial) ? initial : fallbackScope),[language,setLanguage]=useState(""),[number,setNumber]=useState("");
 const selectedHouse=useRef(null);
 useEffect(()=>{
   const button=selectedHouse.current;
   if(!button)return;
   const rail=button.parentElement;
   const item=button.getBoundingClientRect(),area=rail.getBoundingClientRect();
   if(item.left<area.left||item.right>area.right)rail.scrollLeft+=item.left-area.left-(area.width-item.width)/2;
 },[scope]);
 const [sort,setSort]=useState("print"),[query,setQuery]=useState(""),[choice,select]=useState(null);
 const [open,show]=useState(false),[active,setActive]=useState(-1);
 const {isLoaded,userId}=useAuth();
 const [local,save]=useState(null);
 useEffect(()=>{
   if(!isLoaded||!books.some(b=>b.type==="popular"))return;
   function sync(){
     const counts=new Map();
     for(const sample of samples){
       try{counts.set(popularEdition(sample,samples).id,readEntries(sessionStorage,sampleKeyFor(sample,userId,false)).length)}
       catch{counts.set(popularEdition(sample,samples).id,null)}
     }
     save({counts,userId});
   }
   sync();
   window.addEventListener("pageshow",sync);
   return ()=>window.removeEventListener("pageshow",sync);
 },[books,isLoaded,userId]);
 const source=inScope(books,scope).map(b=>b.type==="popular"&&isLoaded&&local&&local.userId===userId?
   {...b,count:local.counts.get(b.id)}:b);
 const languages=[...new Set(source.flatMap(b=>b.versions.map(v=>v.language)))];
 const editions=[...new Set(source.map(b=>b.number))].sort((a,b)=>b-a);
 const options=suggestions(filterShelf(source,{language,number,sort}),query);
 const list=filterShelf(source,{language,number,sort,query,choice});
 const popular=list.filter(b=>b.type==="popular").length;
 const visible=open&&options.length>0;
 function reset(){setLanguage("");setNumber("");setQuery("");select(null);show(false);setActive(-1)}
 function choose(item){select(item);setQuery(item.name);show(false);setActive(-1)}
 function keys(e){
   if(e.key==="Escape"){show(false);setActive(-1)}
   if(e.key==="Enter"){if(visible&&options[active])choose(options[active]);else show(false)}
   if(options.length&&["ArrowDown","ArrowUp"].includes(e.key)){
     e.preventDefault();show(true);
     const next=e.key==="ArrowDown"?(active+1)%options.length:active<=0?options.length-1:active-1;
     setActive(next);
     requestAnimationFrame(()=>document.getElementById("oner-"+next)?.scrollIntoView({block:"nearest"}));
   }
 }
 return <main className={s.page}>
  <h1 className={s.sr}>Okur Alanı</h1>
  <div className={s.hero} role="group" aria-label="Okur alanını seç">
   <button aria-pressed={scope==="platform"} onClick={()=>{setScope("platform");reset()}}>
    <svg width="36" height="36" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13"/><ellipse cx="16" cy="16" rx="6" ry="13"/><path d="M3 16h26M6 8q10 5 20 0M6 24q10-5 20 0"/></svg>
    <span>Kevser Platformu <i>Okur Alanı</i></span>
   </button>
   <div className={s.rail}>
    {tabs.map(p=><button key={p.id} ref={scope===p.id?selectedHouse:null} aria-pressed={scope===p.id} onClick={()=>{setScope(p.id);reset()}}>
     <svg width="35" height="35" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 9Q10 4 2 6v19q7-2 14 2 7-4 14-2V6q-8-2-14 3v18M6 11l6 1m8 0 6-1M6 16l6 1m8 0 6-1"/></svg>
     <span>{p.name} <i>Okur Alanı</i></span>
    </button>)}
   </div>
  </div>
  {unavailable&&<p role="status">Yayınevi kitapları şu anda yüklenemedi.</p>}<div className={s.tools}>
   <div className={s.search} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))show(false)}}>
    <svg width="20" height="20" aria-hidden="true"><circle cx="8" cy="8" r="7"/><path d="m13 13 6 6"/></svg>
    <input type="search" aria-label="Kitap veya yazar adıyla ara" placeholder="Kitap veya yazar adıyla ara" autoComplete="off"
      role="combobox" aria-autocomplete="list" aria-expanded={visible} aria-controls="serh-oneriler"
      aria-activedescendant={visible&&options[active]?"oner-"+active:undefined} value={query}
      onChange={e=>{setQuery(e.target.value);select(null);show(true);setActive(-1)}} onFocus={()=>show(true)} onKeyDown={keys}/>
    <div className={s.dropdown} id="serh-oneriler" role="listbox" hidden={!visible}>
     {options.map((o,i)=><button id={"oner-"+i} type="button" role="option" aria-selected={active===i}
       key={o.key} onMouseDown={e=>e.preventDefault()} onClick={()=>choose(o)}>
       <span>{o.name}{o.field==="title"&&<small>{o.subtitle}</small>}</span><b>{o.field==="title"?"Kitap":"Yazar"}</b>
     </button>)}
    </div>
   </div>
   <select value={language} aria-label="Baskı dili" onChange={e=>setLanguage(e.target.value)}>
    <option value="">Tüm diller</option>{languages.map(l=><option key={l} value={l}>{languageNames[l]||l}</option>)}
   </select>
   <select value={number} aria-label="Baskı numarası" onChange={e=>setNumber(e.target.value)}>
    <option value="">Tüm baskılar</option>{editions.map(n=><option key={n} value={n}>{n}. baskı</option>)}
   </select>
   <select value={sort} aria-label="Sıralama" onChange={e=>setSort(e.target.value)}>
    <option value="print">En çok baskı</option><option value="az">Eser adı · A–Z</option><option value="za">Eser adı · Z–A</option>
    <option value="newest">En yeniler</option><option value="oldest">En eskiler</option>
   </select>
   <span role="status">{list.length} eser <small>{list.filter(b=>b.type==="classic").length} klasik · {popular} popüler kitap · {list.filter(b=>b.type==="publisher").length} yayınevi kitabı</small></span>
  </div>
  <div className={s.help}>
   <span>Kitabı açmak için çift tıklayın veya ekrana bir kez dokunun.</span>
   {(query||language||number)&&<button onClick={reset}>Seçimi temizle ×</button>}
   <a href={"/"+lang+"/books/translation-pool"}>Çeviri defteri →</a>
  </div>
  {source.some(b=>b.type==="popular")&&<p className={s.notice}>Örnek popüler kitaplarda yalnızca bu sekmedeki yorumlarınız sayılır.</p>}
  <section aria-label="Kitap rafı" className={s.shelf}>
    {list.map(book=><Cover key={book.publisher+":"+book.id+":"+language} book={book} language={language}/>)}
  </section>
  {!list.length&&<p className={s.notice}>Bu seçimle eşleşen eser bulunamadı.</p>}
 </main>;
}
