"use client";
import {editionLabel} from "../lib/librarySearch.mjs";
import {pinEdition,editionDetail,editionReturn} from "../lib/editionReturn.mjs";
import {classicShelves,classicOffer} from "../lib/classicTrial.mjs";
import {useState} from "react";
import books from "../lib/klasikler.json";
import {languageNames,workUrl,priceText} from "../lib/classicLabels";
import ClassicActions from "./ClassicActions";
import {searchClassics} from "../lib/classicSearch.mjs";
import useClassicLibrary from "./useClassicLibrary";
import s from "./classicShelf.module.css";

function Book({book, editions, initial, lang, library, detail}){
 const [choice,choose]=useState(initial);
 const edition=editions.find(e=>e.id===choice)||editions[0];
 const offer=classicOffer(edition,library,priceText);
 return <article className={s.card}>
   <div className={s.book}><img src={"/eserler/"+book.cover} alt="" width="64" height="92"/><div><h2>{book.title}</h2><p>{book.author}</p></div></div>
   <div className={s.pills} aria-label="Baskı dili">{[...editions].sort((a,b)=>Number(b.is_original)-Number(a.is_original)).map(e=><button key={e.id} onClick={()=>choose(e.id)} aria-pressed={e.id===edition.id}>{e.language.toUpperCase()}{e.is_original?" · Özgün":""}{editionDetail(editions,e)}</button>)}</div>
   <small>{languageNames[edition.language]||edition.language} · {offer.label}</small>
   <ClassicActions key={edition.id} priceShown edition={edition} lang={lang} library={library} detail={detail}/>
   {detail&&offer.download&&<a href={"/api/classic-access/"+edition.id+"?download=1"}>EPUB indir</a>}
   {detail&&book.id==="246"&&<a href={"/"+lang+"/books/omerhayyam/rubailer"}>Rubailer · Kitap tahlili</a>}
 </article>
}
export default function ClassicShelf({editions,lang,localLanguage,workId,initial,initialFilter="original"}){
 const library=useClassicLibrary();
 const [filter,setFilter]=useState(initialFilter),[query,setQuery]=useState(""),[sort,setSort]=useState("title");
 const counts={};for(const e of editions) counts[e.language]=(counts[e.language]||0)+1;
 const languages=[...new Set([localLanguage,...Object.keys({...languageNames,...counts}).sort((a,b)=>(counts[b]||0)-(counts[a]||0)||a.localeCompare(b))].filter(Boolean))];
 const {visible,hidden,suggestions}=searchClassics(books,editions,{filter,query,sort,workId,initial});
 return <section className={s.shelf}>
 {!workId&&<><div className={s.tools}><input aria-label="Yazar veya kitap adı ile ara" list="classic-search" placeholder="Yazar veya kitap adı ile ara" value={query} onChange={e=>setQuery(e.target.value)}/>
 <datalist id="classic-search">{suggestions.map(v=><option key={v} value={v}/>)}</datalist>
 <select aria-label="Sıralama" value={sort} onChange={e=>setSort(e.target.value)}><option value="title">Eser adı · A–Z</option><option value="author">Yazar adı · A–Z</option></select></div>
 <div className={s.filters}>{["original",...languages,"all"].map(code=><button key={code} aria-pressed={filter===code} onClick={()=>setFilter(code)}>{code==="original"?"Orijinal":code==="all"?"Tüm diller":languageNames[code]||code}</button>)}</div>
 <div role="status" style={{marginBlock:16}}>{visible.length} eser gösteriliyor. {hidden>0&&<>
 {filter==="original"?hidden+" eserin yalnızca çevirisi var.":hidden+" eser başka dillerde mevcut."}{" "}
 <button style={{border:0,background:"transparent",color:"#155844",textDecoration:"underline",cursor:"pointer",font:"inherit"}} onClick={()=>setFilter("all")}>Tüm dillerde göster</button></>}</div></>}
 <div className={workId?s.single:s.grid}>{visible.map(({book,versions,current})=><Book key={filter+":"+book.id+":"+current.id} book={book} editions={versions} initial={current.id} lang={lang} library={library} detail={!!workId}/>)}</div>
 {!visible.length&&!hidden&&<p>Bu seçimle eşleşen baskı bulunamadı.</p>}
 </section>
}
export function ClassicLibrary({lang,library,filtered}){
 if(library.loading)return <p>Kitaplık yükleniyor…</p>;
 if(library.error)return <p>Kitaplık yüklenemedi. <button onClick={library.reload}>Tekrar dene</button></p>;
 const shelves=classicShelves(library.items,books);
 return <section>
 {library.trial&&<p role="status">{library.storageError?"Deneme seçimlerine erişilemedi.":"Deneme seçimleri yalnızca bu sekmede tutulur. Hesabınız ve ödeme durumunuz değişmez."}</p>}
 {!shelves.length&&<p>{filtered?"Aramanıza uygun klasik bulunamadı.":"Henüz klasik eser eklemediniz."}</p>}
 {shelves.map(({trial,groups,total})=><section key={String(trial)} id={trial?"deneme-klasikleri":"hesap-klasikleri"} tabIndex={-1} style={{scrollMarginTop:135,background:trial?"#fcf6e9":"#f2faf7",border:"1px solid "+(trial?"#ded0b2":"#c4ded4"),borderRadius:16,padding:20,marginBlock:16,color:"#153e3b"}}>
 <h2 style={{marginTop:0}}>{trial?"Klasikler · Deneme rafı":"Klasikler · Hesabım"}</h2>
 {Object.entries({owned:"Kitaplığım",pending:"Satın alınmayı bekleyenler",free:"Artık ücretsiz",unknown:"Baskı bilgisi bekleniyor"}).map(([status,label])=>{
 const rows=groups[status];
 if(!rows.length)return null;
 return <section key={status}><h3>{label} ({rows.length})</h3>
 {status==="pending"&&<p>{filtered?"Görünenlerin ":""}{trial?"Deneme toplamı":"Bekleyen tutar"} · {priceText(total)}</p>}
 <ul>{rows.map(i=>{
 const ed=i.classic_editions,book=books.find(b=>b.id===ed?.work_id);
 const path=status==="unknown"?null:pinEdition(workUrl(lang,ed.work_id,ed.language,ed.id||i.edition_id),i.edition_id);
 return <li key={i.edition_id} style={{marginBlock:12}}>
 {path?<a href={path}>{book.title} · {languageNames[ed.language]||ed.language}<small style={{overflowWrap:"anywhere"}}>{editionLabel(i)}</small></a>:<span>{book?.title||"Baskı"} · Baskı bilgileri doğrulanamadı.</span>}
 {status==="pending"&&" · "+priceText(ed.price_kurus)}
 {status==="free"&&<> · <a href={editionReturn(path)}>Ücretsiz edinimi onayla →</a></>}
 {status==="owned"&&<> · <a href={"/api/classic-access/"+encodeURIComponent(i.edition_id)+"?lang="+lang}>Baskıyı aç</a></>}
 {trial&&<> · <button onClick={()=>library.select(i.edition_id,false)}>Denemeden çıkar</button></>}</li>
 })}</ul></section>
 })}
 </section>)}
 </section>
}
