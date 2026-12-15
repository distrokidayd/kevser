"use client";
import {useEffect,useState} from "react";
import styles from "../[lang]/books/katalog.module.css";

export default function BookTranslationDraft({storageKey,title,edition}){
  const [items,setItems]=useState(null);
  const [revision,setRevision]=useState(0);
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/book-translations?edition="+encodeURIComponent(edition),{signal:controller.signal})
      .then(async response=>{
        if(!response.ok)throw Error();
        const data=await response.json();
        if(!controller.signal.aborted)setItems(data.items);
      }).catch(()=>{if(!controller.signal.aborted)setItems(false)});
    return ()=>controller.abort();
  },[edition,revision]);
  async function share(){
    setBusy(true);
    try{
      const response=await fetch("/api/book-translations",{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...draft,edition})
      });
      const data=await response.json();
      if(!response.ok){setMessage(data.error);return}
      setMessage("Öneriniz Çeviriler bölümünde yer alıyor.");
      setRevision(n=>n+1);
    }catch{setMessage("Gönderim doğrulanamadı. Tekrar deneyebilirsiniz.")}
    finally{setBusy(false)}
  }
  const [draft,setDraft]=useState(null);
  const [message,setMessage]=useState("");
  useEffect(()=>{
    const fields={section:"",source:"",language:"Türkçe",translation:""};
    try{
      const saved=JSON.parse(localStorage.getItem(storageKey));
      for(const key of Object.keys(fields)){
        if(typeof saved?.[key]==="string") fields[key]=saved[key];
      }
    }catch{}
    setDraft(fields);
  },[storageKey]);
  function save(event){
    event.preventDefault();
    try{
      localStorage.setItem(storageKey,JSON.stringify(draft));
      setMessage("Taslak bu cihazda kaydedildi.");
    }catch{setMessage("Taslak kaydedilemedi. Metninizi sayfadan ayrılmadan kopyalayın.")}
  }
  return <section className={styles.paper} aria-labelledby="translation-title">
    <h2 id="translation-title">{title} · Çeviriler</h2>
    {items===false && <button onClick={()=>setRevision(n=>n+1)}>Çevirileri yeniden yükle</button>}
    {items?.length===0 && <p>Bu baskı için henüz çeviri önerisi yok.</p>}
    {Array.isArray(items)&&items.map(item=><article key={item.id}>
      <h3>{item.section} · {item.language}</h3>
      <p dir="auto" style={{whiteSpace:"pre-wrap"}}>{item.translation}</p>
      <details><summary>Kaynak metin</summary><p dir="auto" style={{whiteSpace:"pre-wrap"}}>{item.source}</p></details>
    </article>)}
    <h3>Çeviri öner</h3>
    <p>Taslak bu cihazda saklanır. Paylaştığınızda kaynak metin ve çeviri tüm okurlara görünür.</p>
    <form onSubmit={save} className={styles.reader}>
      {[["section","Bölüm veya sayfa"],["language","Çeviri dili"],["source","Kaynak metin"],["translation","Çevirim"]].map(([key,label])=>{
        const props={value:draft?.[key]||"",disabled:!draft||busy,maxLength:key==="section"?200:key==="language"?60:12000,dir:"auto",onChange:e=>{setDraft({...draft,[key]:e.target.value});setMessage("Kaydedilmemiş değişiklik");}};
        return <label key={key}>{label}{key==="source"||key==="translation"?<textarea rows={5} {...props}/>:<input {...props}/>}</label>
      })}
      <button disabled={!draft||busy}>Taslağı kaydet</button>{" "}
      <button type="button" onClick={share} disabled={busy||!draft||Object.values(draft).some(v=>!v.trim())}>Öneriyi herkese açık paylaş</button>
      <p role="status">{message}</p>
    </form>
  </section>
}
