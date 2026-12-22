"use client";
import {useState,useEffect,useRef} from "react";
import {useAuth} from "@clerk/nextjs";
import styles from "./popularSample.module.css";
import shelf from "./classicShelf.module.css";


import samples from "../lib/popularSamples.json";
import pages from "../lib/popularPages.json";
import {bookmark,markPage} from "../lib/sampleBookmark.mjs";
import {languageNames} from "../lib/classicLabels";
import {popularOffer,popularHref,sampleTextKey,readPopular,changePopular} from "../lib/popularLibrary.mjs";

export default function PopularSample({sample}){
  const {isLoaded,userId}=useAuth();
  return <SampleReader key={JSON.stringify([isLoaded,userId,popularHref(sample)])} ready={isLoaded}
    member={userId} sample={sample}/>;
}

function SampleReader({sample,member,ready}){
  const [title,,,price]=sample;
  const offer=popularOffer(price);
  const dialog=useRef(null);
  const [added,setAdded]=useState(null);
  const href=popularHref(sample),work=sampleTextKey(sample),texts=pages[work]||[];
  const [page,turn]=useState(0);
  const [last,remember]=useState(0);
  const [unsaved,warn]=useState(false);
  function openPage(number){
    if(dialog.current&&!dialog.current.open)dialog.current.showModal();
    turn(number);
    remember(number);
    try{markPage(sessionStorage,work,texts.length,number,member);warn(false)}catch{warn(true)}
    requestAnimationFrame(()=>{
      const reader=document.getElementById("ornek-metin");
      reader?.focus({preventScroll:true});
      reader?.scrollIntoView({block:"start"});
    });
  }
  useEffect(()=>{
    if(!ready)return;
    let n=0;
    try{n=bookmark(sessionStorage,work,texts.length,member)}catch{warn(true)}
    remember(n);
    if(texts.length&&location.hash==="#ornek-metin")openPage(n||1);
  },[work,member,ready]);
  const [error,setError]=useState(false);
  useEffect(()=>{
    if(!ready)return;
    function sync(){
      try{setAdded(readPopular(sessionStorage,samples,member).some(b=>b.href===href));setError(false)}catch{setError(true)}
    }
    sync();window.addEventListener("pageshow",sync);
    return ()=>window.removeEventListener("pageshow",sync);
  },[href,member,ready]);
  function toggle(){
    try{
      const current=changePopular(sessionStorage,samples,href,!added,member);
      setAdded(current.some(b=>b.href===href));
    }catch{setError(true)}
  }
  return <div className={styles.edition}>
    <nav aria-label="Baskı dilleri" className={shelf.pills}>
      {samples.filter(r=>r[7]===sample[7]&&r[8]===sample[8]).map(r=>
        <a key={popularHref(r)} aria-current={popularHref(r)===href?"page":undefined} href={popularHref(r)}>{languageNames[r[9]||"tr"]||r[9]}</a>)}
    </nav>
    <strong>{offer.label}</strong>
    <div className={shelf.actions}>
      <button className={shelf.add} disabled={!offer.known||!ready||added===null||error||(added&&!price)} onClick={toggle}>
        {!offer.known?"Fiyatı kontrol edin":added?(price?"Bekleyenlerden çıkar":"Kitaplığımda"):price?"Satın almak üzere kitaplığa ekle":"Kitaplığıma ekle"}
      </button>
      <button className={shelf.detail} id="ornek-ac" disabled={!ready||!texts.length} onClick={()=>openPage(last||1)}>
        {!texts.length?"Bu dilde örnek yok":last?"Okumaya devam et · "+last+". sayfa":"Örnek sayfaları oku"}
      </button>
    </div>
    <small role="status">{error?"Kitaplık kaydına erişilemiyor.":added&&offer.group==="pending"?"Satın alınmayı bekliyor.":null}</small>
    <p><a href="/tr/profile?sekme=kitaplik#populer-raf">Kitaplığımı aç</a></p>
    <p><a href="/tr/books/tur/populer-kitaplar">← Popüler Kitaplar</a></p>
    <small>Örnek baskı · Ödeme alınmaz.</small>
    <dialog ref={dialog} onClose={()=>turn(0)} className={styles.reader} aria-label={title+" örneği"}>
      {page>0&&<article tabIndex={-1} id="ornek-metin">
        <header>{title} · Örnek metin</header>
        <div aria-live="polite">
          <p>{texts[page-1]}</p>
          <small>{page} / {texts.length} · {page===texts.length?"Örnek bitti":"Örnek sayfa"}</small>
        </div>
        <footer>
          <button disabled={page===1} onClick={()=>openPage(page-1)}>← Önceki</button>
          <button disabled={page===texts.length} onClick={()=>openPage(page+1)}>Sonraki →</button>
          <button onClick={()=>dialog.current.close()}>Kapat</button>
        </footer>
        {unsaved&&<small role="status">Bu sekmede okuma yeriniz saklanamadı.</small>}
      </article>}
    </dialog>
  </div>;
}
