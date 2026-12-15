"use client";
import {useEffect,useState,useRef} from "react";
import {takePassage,translationKey,translationStart} from "../lib/passageDraft.mjs";
import {SignInButton,useAuth} from "@clerk/nextjs";
import styles from "../[lang]/books/katalog.module.css";

export default function BookTranslationDraft({storageKey,title,edition,sealUrl}){
  const {isLoaded,isSignedIn}=useAuth();
  const [needsSeal,setNeedsSeal]=useState(false);
  const [review,setReview]=useState(false);
  const [shared,setShared]=useState("");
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
    if(!review || busy || !isSignedIn || !draft || shared===JSON.stringify(draft))return;
    setBusy(true);
    setMessage("");
    try{
      const response=await fetch("/api/book-translations",{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...draft,edition})
      });
      const data=await response.json();
      setNeedsSeal(response.status===403);
      if(!response.ok){setMessage(data.error || "Öneri kaydedilemedi.");return}
      setShared(JSON.stringify(draft));
      setReview(false);
      setMessage("Öneriniz Çeviriler bölümünde yer alıyor.");
      setRevision(n=>n+1);
    }catch{setMessage("Gönderim doğrulanamadı. Tekrar deneyebilirsiniz.")}
    finally{setBusy(false)}
  }
  const [draft,setDraft]=useState(null);
  const [incoming,setIncoming]=useState(null);
  const [replace,setReplace]=useState(false);
  const initialized=useRef(null);
  const [message,setMessage]=useState("");
  useEffect(()=>{
    if(initialized.current===storageKey)return;
    initialized.current=storageKey;
    const fields={section:"",source:"",language:"Türkçe",translation:""};
    try{
      const saved=JSON.parse(localStorage.getItem(storageKey));
      for(const key of Object.keys(fields)){
        if(typeof saved?.[key]==="string") fields[key]=saved[key];
      }
    }catch{}
    let passage=null;
    if(location.hash==="#ceviri-yaz"){
      try{passage=takePassage(sessionStorage,edition,translationKey)}
      catch{setMessage("Seçim okunamadı. Metni okuma sayfasından yeniden seçin.")}
      requestAnimationFrame(()=>document.getElementById("ceviri-yaz")?.scrollIntoView({block:"start"}));
    }
    const start=translationStart(fields,passage);
    setDraft(start.draft);
    setIncoming(start.incoming||null);
  },[storageKey,edition]);
  function save(event){
    event.preventDefault();
    if(!draft||incoming||busy)return;
    if(replace&&!window.confirm("Bu baskıda kayıtlı taslağınız yeni çeviriyle değiştirilsin mi?"))return;
    try{
      localStorage.setItem(storageKey,JSON.stringify(draft));
      setReplace(false);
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
    <h3 id="ceviri-yaz" style={{scrollMarginTop:120}}>Çeviri öner</h3>
    {incoming&&<aside style={{background:"#f6f0dd",padding:18,borderRadius:12,overflowWrap:"anywhere"}}>
      <strong>Bu baskı için kayıtlı bir taslağınız var.</strong>
      <p>Kayıtlı taslak · {draft.section||"Bölüm belirtilmedi"}</p>
      <blockquote dir="auto">{(draft.source||draft.translation).slice(0,180)}</blockquote>
      <p>Yeni seçim · {incoming.section}</p>
      <blockquote dir="auto">{incoming.source.slice(0,180)}</blockquote>
      <p>Yeni seçimi açarsanız eski taslak, değişikliği kaydetmeyi onaylayana kadar cihazda kalır.</p>
      <button onClick={()=>setIncoming(null)}>Kayıtlı taslağa devam et</button>{" "}
      <button onClick={()=>{setDraft(incoming);setIncoming(null);setReplace(true);setMessage("Yeni seçim henüz kaydedilmedi.")}}>Yeni seçimle başla</button>
    </aside>}
    <p>Taslak bu cihazda saklanır. Paylaştığınızda kaynak metin ve çeviri tüm okurlara görünür.</p>
    <form hidden={!!incoming} style={incoming?{display:"none"}:undefined} onSubmit={save} className={styles.reader}>
      {[["section","Bölüm veya sayfa"],["language","Çeviri dili"],["source","Kaynak metin"],["translation","Çevirim"]].map(([key,label])=>{
        const props={value:draft?.[key]||"",disabled:!draft||busy,maxLength:key==="section"?200:key==="language"?60:12000,dir:"auto",onChange:e=>{setReview(false);setDraft({...draft,[key]:e.target.value});setMessage("Kaydedilmemiş değişiklik");}};
        return <label key={key}>{label}{key==="source"||key==="translation"?<textarea rows={5} {...props}/>:<input {...props}/>}</label>
      })}
      <button disabled={!draft||busy}>Taslağı kaydet</button>{" "}
      {shared===JSON.stringify(draft) ? <span>Bu öneriyi paylaştınız.</span> :
        !review ? <button type="button" onClick={()=>setReview(true)} disabled={busy||!draft||Object.values(draft).some(v=>!v.trim())}>Paylaşmadan önce incele</button> :
        <section aria-label="Çeviri önizlemesi" style={{overflowWrap:"anywhere"}}>
          <h3>{title} · {draft.section} · {draft.language}</h3>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,16rem),1fr))",gap:"1rem"}}>
            <div><strong>Kaynak metin</strong><p dir="auto" style={{whiteSpace:"pre-wrap"}}>{draft.source}</p></div>
            <div><strong>Çevirim</strong><p dir="auto" style={{whiteSpace:"pre-wrap"}}>{draft.translation}</p></div>
          </div>
          <p>Bu öneri kitabın Çeviriler sekmesinde tüm okurlara görünür. Paylaşmak için kitabın mührü gerekir.</p>
          {needsSeal && <p><a href={sealUrl} target="_blank" rel="noopener noreferrer">Yeni sekmede mühür ekle ↗</a> Ardından bu sekmeye dönüp paylaşımı tekrar deneyin.</p>}
          {isLoaded && !isSignedIn ? <SignInButton mode="modal"><button type="button">Paylaşmak için giriş yap</button></SignInButton> :
            <button type="button" onClick={share} disabled={!isLoaded||busy}>{busy?"Paylaşılıyor…":"Öneriyi herkese açık paylaş"}</button>}
          {" "}<button type="button" disabled={busy} onClick={()=>setReview(false)}>Önizlemeyi kapat</button>
        </section>}
      <p role="status">{message}</p>
    </form>
  </section>
}
