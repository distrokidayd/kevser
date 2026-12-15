"use client";
import {useState} from "react";
import books from "../lib/klasikler.json";
import {languageNames,workUrl,priceText} from "../lib/classicLabels";
import ClassicActions from "./ClassicActions";
import useClassicLibrary from "./useClassicLibrary";
import s from "./classicShelf.module.css";

function Book({book, editions, initial, lang, library, detail}){
 const [choice,choose]=useState(initial);
 const edition=editions.find(e=>e.id===choice)||editions[0];
 return <article className={s.card}>
   <div className={s.book}><img src={"/eserler/"+book.cover} alt="" width="64" height="92"/><div><h2>{book.title}</h2><p>{book.author}</p></div></div>
   <div className={s.pills} aria-label="Baskı dili">{[...editions].sort((a,b)=>Number(b.is_original)-Number(a.is_original)).map(e=><button key={e.id} onClick={()=>choose(e.id)} aria-pressed={e.id===edition.id}>{e.language.toUpperCase()}{e.is_original?" · Özgün":""}</button>)}</div>
   <small>{languageNames[edition.language]||edition.language} · {edition.price_kurus?priceText(edition.price_kurus):"Ücretsiz"}</small>
   <ClassicActions edition={edition} lang={lang} status={library.statuses[edition.id]} onChange={library.reload} detail={detail}/>
   {detail&&edition.source_kind==="catalog"&&<a href={"/api/classic-access/"+edition.id+"?download=1"}>EPUB indir</a>}
   {detail&&book.id==="246"&&<a href={"/"+lang+"/books/omerhayyam/rubailer"}>Rubailer · Kitap tahlili</a>}
 </article>
}
export default function ClassicShelf({editions,lang,localLanguage,workId,initial}){
 const library=useClassicLibrary();
 const [filter,setFilter]=useState("original"),[query,setQuery]=useState(""),[sort,setSort]=useState("title");
 const counts={};for(const e of editions) counts[e.language]=(counts[e.language]||0)+1;
 const languages=[...new Set([localLanguage,...Object.keys({...languageNames,...counts}).sort((a,b)=>(counts[b]||0)-(counts[a]||0)||a.localeCompare(b))].filter(Boolean))];
 const normalize=v=>v.toLocaleLowerCase("tr").normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ı","i");
 const found=books.filter(b=>!workId||workId===b.id).map(book=>{
  const versions=editions.filter(e=>e.work_id===book.id);
  const current=workId?(versions.find(e=>e.id===initial)||versions.find(e=>e.is_original)||versions[0]):versions.find(e=>filter==="original"?e.is_original:e.language===filter);
  return {book,versions,current};
 }).filter(v=>v.current).sort((a,b)=>a.book[sort].localeCompare(b.book[sort],"tr"));
 const visible=found.filter(({book})=>normalize(book.title+" "+book.author).includes(normalize(query.trim())));
 return <section className={s.shelf}>
 {!workId&&<><div className={s.tools}><input aria-label="Yazar veya kitap adı ile ara" list="classic-search" placeholder="Yazar veya kitap adı ile ara" value={query} onChange={e=>setQuery(e.target.value)}/>
 <datalist id="classic-search">{[...new Set(found.flatMap(({book})=>[book.title,book.author]))].map(v=><option key={v} value={v}/>)}</datalist>
 <select aria-label="Sıralama" value={sort} onChange={e=>setSort(e.target.value)}><option value="title">Eser adı · A–Z</option><option value="author">Yazar adı · A–Z</option></select></div>
 <div className={s.filters}>{["original",...languages].map(code=><button key={code} aria-pressed={filter===code} onClick={()=>setFilter(code)}>{code==="original"?"Orijinal":languageNames[code]||code}</button>)}</div></>}
 <div className={workId?s.single:s.grid}>{visible.map(({book,versions,current})=><Book key={book.id+current.id} book={book} editions={versions} initial={current.id} lang={lang} library={library} detail={!!workId}/>)}</div>
 {!visible.length&&<p>Bu seçimle eşleşen baskı bulunamadı.</p>}
 </section>
}
export function ClassicLibrary({lang,library,filtered}){
 if(library.loading)return <p>Kitaplık yükleniyor…</p>;
 if(library.error)return <p>Kitaplık yüklenemedi. <button onClick={library.reload}>Tekrar dene</button></p>;
 return <section>{[["owned","Kitaplığım"],["pending","Satın alınmayı bekleyenler"]].map(([status,label])=>{
 const rows=library.items.filter(i=>i.status===status);
 return <section key={status}><h2>{label} ({rows.length})</h2>{rows.length?<ul>{rows.map(i=>{
 if(!i.classic_editions)return <li key={i.edition_id}>Baskı bilgileri eksik.</li>;
 const ed=i.classic_editions,book=books.find(b=>b.id===ed.work_id);
 return <li key={i.edition_id}><a href={workUrl(lang,ed.work_id,ed.language)}>{book?.title||ed.work_id} · {languageNames[ed.language]||ed.language}</a>{status==="pending"&&" · "+priceText(ed.price_kurus)}</li>
 })}</ul>:<p>{filtered?"Bu bölümde eşleşme yok.":"Bu bölümde henüz kitap yok."}</p>}</section>
 })}</section>
}
