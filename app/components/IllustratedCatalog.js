"use client";
import {editionDetail} from "../lib/editionReturn.mjs";
import {useState} from "react";
import books from "../lib/klasikler.json";
import samples from "../lib/popularSamples.json";
import {languageNames,priceText} from "../lib/classicLabels";
import {selectLanguage,searchClassics,searchPopular} from "../lib/classicSearch.mjs";
import {classicOffer} from "../lib/classicTrial.mjs";
import ClassicActions from "./ClassicActions";
import useClassicLibrary from "./useClassicLibrary";
import {popularHref,popularOffer} from "../lib/popularLibrary.mjs";
import PopularLibrary,{usePopularLibrary} from "./PopularLibrary";
import s from "./illustrated.module.css";

const pictures=["deniz","okur","matbaa","studyo","terazi"];
const colors=["#123e42","#6f2220","#13264b","#482038","#453327"];
export function Cover({title,author,index}){
 const n=index%pictures.length;
 return <div className={s.cover} aria-hidden="true" style={{"--leather":colors[n],"--art":"url(/kevser/"+pictures[n]+".jpg)"}}>
   <small>{author}</small><span>{title}</span>
 </div>;
}

function ClassicCard({row,library,lang}){
 const {book,versions,current}=row;
 const [id,setId]=useState(current.id);
 const ed=versions.find(v=>v.id===id)||current;
 const idx=({"1497":4,"246":1,"1000":0,"16949":2})[book.id]??books.indexOf(book);
 return <article className={s.card}>
   <Cover title={book.title} author={book.author} index={idx}/>
   <small>{languageNames[ed.language]||ed.language} · {ed.is_original?"Özgün baskı":"Çeviri"}</small>
   <h2>{book.title}</h2><p>{book.author}</p>
   <div className={s.versions} role="group" aria-label={book.title+" baskıları"}>
     {[...versions].sort((a,b)=>Number(b.is_original)-Number(a.is_original)).map(v=>
       <button key={v.id} aria-pressed={v.id===ed.id} onClick={()=>setId(v.id)}>{v.language.toUpperCase()}{editionDetail(versions,v)}</button>)}
     <strong>{classicOffer(ed,library,priceText).label}</strong>
   </div>
   <div className={s.actions}><ClassicActions key={ed.id} priceShown edition={ed} lang={lang} library={library}/></div>
 </article>;
}
function Classics({results,lang,filters}){
 const library=useClassicLibrary();
 return <div className={s.grid}>{results.map(row=>
   <ClassicCard key={row.book.id+":"+filters.join(",")} row={row} lang={lang} library={library}/>)}</div>;
}
function Popular({results}){
 const shelf=usePopularLibrary(true);
 return <>
  <div className={s.grid}>{results.map(sample=>{
    const [title,author,type,price,,,,writer,work,language="tr"]=sample;
    const offer=popularOffer(price);
    const href=popularHref(sample),added=shelf.books.some(book=>book.href===href);
    return <article key={href} className={s.card}>
      <Cover title={title} author={author} index={samples.indexOf(sample)}/>
      <small>{type} · {languageNames[language]||language}</small>
      <h2>{title}</h2><p>{author}</p>
      <div className={s.versions}><span>{language.toUpperCase()}</span><strong>{offer.label}</strong></div>
      <div className={s.actions}><div>
       <button disabled={!offer.known||added||shelf.loading||shelf.error} onClick={()=>shelf.add(href)}>
        {!offer.known?"Fiyatı kontrol edin":added?(price?"Satın alınmayı bekliyor":"Kitaplığımda"):price?"Satın almak üzere kitaplığa ekle":"Kitaplığıma ekle"}</button>
       <a href={href}>Kitap sayfasına git</a>
      </div></div>
    </article>;
  })}</div>
  <PopularLibrary shelf={shelf} inCatalog/>
  <a href="/tr/profile?sekme=kitaplik#populer-raf">Profilde örnek kitaplığımı aç →</a>
 </>;
}

export default function IllustratedCatalog({popular,lang,editions,localLanguage,children}){
 const [filters,set]=useState([popular?"all":"original"]);
 const [multi,toggle]=useState(false),[more,expand]=useState(false);
 const [query,search]=useState(""),[sort,order]=useState(popular?"featured":"title"),[genre,choose]=useState("Tümü");
 const counts={};
 for(const v of editions)counts[v.language]=(counts[v.language]||0)+1;
 if(popular)for(const sample of samples){const code=sample[9]||"tr";counts[code]=(counts[code]||0)+1}
 const langs=[...new Set([localLanguage,...Object.keys({...languageNames,...counts}).sort((a,b)=>
   (counts[b]||0)-(counts[a]||0)||a.localeCompare(b)),"en","fr","ar","fa"].filter(Boolean))];
 const first=[...new Set([langs[0],...langs.filter(c=>counts[c]),"en","fr","ar","fa","de","it","es",...langs])].slice(0,popular?8:17);
 const codes=[popular?"all":"original",...(more?langs:[...new Set([...first,...filters.filter(c=>langs.includes(c))])]),...(popular?[]:["all"])];
 const {visible,suggestions}=popular?{visible:searchPopular(samples,filters,genre,query,sort),suggestions:samples.flatMap(v=>v.slice(0,2))}:
    searchClassics(books,editions,{filter:filters,query,sort});
 function clear(){set(["all"]);search("");choose("Tümü")}
 return <main className={s.page+" "+(popular?s.day:s.night)}>
   <div className={s.hero}><div><small>KEVSER　／　KİTAPLIK</small>{children}
    <i>{popular?"Yeni kitaplar, yeni sesler":"Özgün metinler ve çevirileri"}</i></div></div>
   <div className={s.body}>
    <section className={s.panel} aria-label="Katalog filtreleri">
      <div className={s.tools}>
       <input type="search" aria-label="Kitap veya yazar adıyla ara" list="eserler" placeholder="Kitap veya yazar adıyla ara" value={query} onChange={e=>search(e.target.value)}/>
       <datalist id="eserler">{[...new Set(suggestions)].map(v=><option key={v} value={v}/>)}</datalist>
       <span><kbd>Ctrl</kbd> ile birden fazla dil seçebilirsiniz.</span>
       <button aria-pressed={multi} onClick={()=>toggle(!multi)}>Çoklu seçim</button>
       <select aria-label="Sıralama" value={sort} onChange={e=>order(e.target.value)}>
        {popular&&<option value="featured">Öne çıkanlar</option>}
        <option value="title">Eser adı · A–Z</option><option value="author">Yazar adı · A–Z</option>
       </select>
      </div>
      {popular&&<div className={s.group}><b>Kitap türü</b><div>{["Tümü",...new Set(samples.map(v=>v[2]))].map(v=>
        <button key={v} aria-pressed={genre===v} onClick={()=>choose(v)}>{v}</button>)}</div></div>}
      <div className={s.group}><b>Baskı dili</b><div>{codes.map(code=>
        <button key={code} aria-pressed={filters.includes(code)} onClick={e=>{
          const combine=multi||e.ctrlKey||e.metaKey;
          set(prev=>selectLanguage(prev,code,combine));
        }}>{code==="original"?"Orijinal":code==="all"?"Tüm diller":languageNames[code]||code}</button>)}
        <button aria-expanded={more} onClick={()=>expand(!more)}>{more?"Daha az ↑":"Diğer diller ↓"}</button>
      </div></div>
    </section>
    <div className={s.info}><span role="status">{visible.length} eser{popular?" · Örnek kitaplar ve fiyatlar. Ödeme alınmaz.":""}</span>
     <button onClick={clear}>Seçimi temizle ×</button></div>
    {!visible.length&&<p>Bu seçimle eşleşen baskı bulunamadı. <button onClick={()=>set(["all"])}>Tüm dillerde göster</button></p>}
    {popular?<Popular results={visible}/>:<Classics results={visible} filters={filters} lang={lang}/>}
   </div>
 </main>;
}
