"use client";
import {useState,useEffect} from "react";
import {useAuth} from "@clerk/nextjs";
import styles from "./popularSample.module.css";

import samples from "../lib/popularSamples.json";
import pages from "../lib/popularPages.json";
import {bookmark,markPage} from "../lib/sampleBookmark.mjs";
import {readPopular,changePopular} from "../lib/popularLibrary.mjs";

export default function PopularSample({sample}){
  const {isLoaded,userId}=useAuth();
  if(!isLoaded)return <p role="status">Örnek kitap yükleniyor…</p>;
  return <SampleReader key={JSON.stringify([userId,sample[8]])} member={userId} sample={sample}/>;
}

function SampleReader({sample,member}){
  const [title,author,type,price,color,sun,summary]=sample;
  const [added,setAdded]=useState(null);
  const work=sample[8],texts=pages[work];
  const [page,turn]=useState(0);
  const [last,remember]=useState(0);
  const [unsaved,warn]=useState(false);
  function openPage(number){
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
    let n=0;
    try{n=bookmark(sessionStorage,work,texts.length,member)}catch{warn(true)}
    remember(n);
    if(location.hash==="#ornek-metin")openPage(n||1);
  },[work,member]);
  const [error,setError]=useState(false);
  useEffect(()=>{
    function sync(){
      try{setAdded(readPopular(sessionStorage,samples,member).some(b=>b.title===title));setError(false)}catch{setError(true)}
    }
    sync();window.addEventListener("pageshow",sync);
    return ()=>window.removeEventListener("pageshow",sync);
  },[title,member]);
  function toggle(){
    try{
      const current=changePopular(sessionStorage,samples,title,!added,member);
      setAdded(current.some(b=>b.title===title));
    }catch{setError(true)}
  }
  return <main className={styles.page}>
    <a href="/tr/books/tur/populer-kitaplar">← Popüler Kitaplar’a dön</a>
    <section>
      <div className={styles.cover} aria-hidden="true" style={{backgroundColor:color,"--sun":sun}}>
        <small>{author}</small>{title}
      </div>
      <div>
        <small>{type} · Türkçe · Örnek baskı</small>
        <h1>{title}</h1>
        <h2>{author}</h2>
        <p>{summary}</p>
        <strong>{price?price+" ₺":"Ücretsiz"}</strong>
        <p><button id="ornek-ac" onClick={()=>openPage(last||1)}>{last?"Okumaya devam et · "+last+". sayfa":"Örnek sayfaları oku"}</button></p>
        <p role="status">{error?"Bu sekmede kitaplık kaydına erişilemiyor.":added?(price?"Satın alınmayı bekliyor.":"Örnek kitaplığınızda."):null}</p>
        {!error&&(!added||price>0)&&<button disabled={added===null} onClick={toggle}>
          {added?"Bekleyenlerden çıkar":price?"Satın alınmak üzere kitaplığa ekle":"Kitaplığıma ekle"}
        </button>}
        <p><a href="/tr/profile?sekme=kitaplik#populer-raf">Profilde örnek kitaplığımı aç →</a></p>
        <p><small>Eser ve fiyat örnektir. Seçimleriniz ve okuma yeriniz bu sekmedeki {member?"üye":"misafir"} rafında kalır. Ödeme alınmaz.</small></p>
      </div>
    </section>
    {page>0&&<article tabIndex={-1} className={styles.reader} id="ornek-metin" aria-label={title+" örneği"}>
      <header>{title} · Tasarım için yazılmış örnek metin</header>
      <div aria-live="polite" aria-atomic="true">
        <p>{texts[page-1]}</p>
        <small>{page} / {texts.length} · {page===texts.length?"Örnek bitti":"Örnek sayfa"}</small>
      </div>
      <footer>
        <button disabled={page===1} onClick={()=>openPage(page-1)}>← Önceki</button>
        <button disabled={page===texts.length} onClick={()=>openPage(page+1)}>Sonraki →</button>
        <button onClick={()=>{turn(0);document.getElementById("ornek-ac")?.focus()}}>Kapat</button>
      </footer>
      {unsaved&&<small role="status">Bu sekmede okuma yeriniz saklanamadı.</small>}
    </article>}
  </main>;
}
