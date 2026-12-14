"use client";
import {useEffect,useState} from "react";
import styles from "../[lang]/books/katalog.module.css";

export default function BookTranslationDraft({storageKey,title}){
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
    <p>Bir bölüm seçip özgün metni ve çevirinizi yan yana değerlendirmek için bu cihazda taslak tutabilirsiniz.</p>
    <form onSubmit={save} className={styles.reader}>
      {[["section","Bölüm veya sayfa"],["language","Çeviri dili"],["source","Kaynak metin"],["translation","Çevirim"]].map(([key,label])=>{
        const props={value:draft?.[key]||"",disabled:!draft,required:true,onChange:e=>{setDraft({...draft,[key]:e.target.value});setMessage("Kaydedilmemiş değişiklik");}};
        return <label key={key}>{label}{key==="source"||key==="translation"?<textarea rows={5} {...props}/>:<input {...props}/>}</label>
      })}
      <button disabled={!draft}>Taslağı kaydet</button> <span role="status">{message}</span>
    </form>
  </section>
}
