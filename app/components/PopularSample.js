"use client";
import {useState,useEffect} from "react";
import styles from "./popularSample.module.css";

import samples from "../lib/popularSamples.json";
import {readPopular,changePopular} from "../lib/popularLibrary.mjs";

export default function PopularSample({sample}){
  const [title,author,type,price,color,sun,summary]=sample;
  const [added,setAdded]=useState(null);
  const [error,setError]=useState(false);
  useEffect(()=>{
    function sync(){
      try{setAdded(readPopular(sessionStorage,samples).some(b=>b.title===title));setError(false)}catch{setError(true)}
    }
    sync();window.addEventListener("pageshow",sync);
    return ()=>window.removeEventListener("pageshow",sync);
  },[title]);
  function toggle(){
    try{
      const current=changePopular(sessionStorage,samples,title,!added);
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
        <p role="status">{error?"Bu sekmede kitaplık kaydına erişilemiyor.":added?(price?"Satın alınmayı bekliyor.":"Örnek kitaplığınızda."):null}</p>
        {!error&&(!added||price>0)&&<button disabled={added===null} onClick={toggle}>
          {added?"Bekleyenlerden çıkar":price?"Satın alınmak üzere kitaplığa ekle":"Kitaplığıma ekle"}
        </button>}
        <p><a href="/tr/profile?sekme=kitaplik#populer-raf">Profilde örnek kitaplığımı aç →</a></p>
        <p><small>Eser ve fiyat örnektir. Seçiminiz bu sekmede kalır. Ödeme alınmaz.</small></p>
      </div>
    </section>
  </main>;
}
