"use client";
import {useEffect,useState} from "react";
import {useLanguage} from "../context/LanguageContext";
import {useAuth} from "@clerk/nextjs";
import {trialLanguages,saveTrialLanguages} from "../lib/languagePreferences.mjs";
import {translations} from "../lib/translations";
import {languageNames} from "../lib/classicLabels";
import styles from "./memberInbox.module.css";

const menus=Object.keys(translations);
const names=[...new Set([...menus,...Object.values(languageNames)])];
function values(profile){
  const nativeLanguage=profile.native_language||"";
  const known=Array.isArray(profile.known_languages)?profile.known_languages:[];
  return {nativeLanguage,knownLanguages:known.filter(n=>n!==nativeLanguage),
    siteLanguage:profile.site_language||(menus.includes(nativeLanguage)?nativeLanguage:"Türkçe")};
}
export default function MemberLanguages(){
  const {isLoaded,userId,sessionId}=useAuth();
  if(!isLoaded||!userId||!sessionId)return null;
  return <LanguageForm key={JSON.stringify([userId,sessionId])} userId={userId} sessionId={sessionId}/>;
}
function LanguageForm({userId,sessionId}){
  const {reloadLanguage,trial}=useLanguage();
  const [saved,setSaved]=useState(null),[form,setForm]=useState(null);
  const [busy,setBusy]=useState(false),[message,tell]=useState("");
  const [revision,reload]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    tell("");
    if(trial){
      let local;
      try{local=trialLanguages(sessionStorage,userId,names,menus)}catch{}
      const initial=values(local||{});
      setSaved(initial);setForm(initial);return;
    }
    fetch("/api/get-my-profile",{headers:{"x-kevser-member":userId,"x-kevser-session":sessionId},cache:"no-store",signal:controller.signal}).then(async response=>{
      const data=await response.json();
      if(!response.ok||!data.success||data.profile?.id!==userId)throw Error();
      if(controller.signal.aborted)return;
      const initial=values(data.profile);
      setSaved(initial);setForm(initial);
    }).catch(()=>{if(!controller.signal.aborted)tell("Dil tercihleri yüklenemedi.")});
    return ()=>controller.abort();
  },[revision,userId,sessionId,trial]);
  function edit(patch){tell("");setForm({...form,...patch})}
  async function save(e){
    e.preventDefault();if(busy)return;
    setBusy(true);tell("");
    try{
      if(trial){
        const result=values(saveTrialLanguages(sessionStorage,userId,form,names,menus));
        setSaved(result);setForm(result);
        await reloadLanguage();tell("Dil seçiminiz bu sekmede uygulandı.");return;
      }
      const response=await fetch("/api/update-language",{method:"POST",headers:{"Content-Type":"application/json","x-kevser-member":userId,"x-kevser-session":sessionId},body:JSON.stringify(form)});
      const data=await response.json();
      if(!response.ok||!data.success||!data.profile){tell(data.error||"Kayıt doğrulanamadı.");return}
      const result=values(data.profile);
      setSaved(result);setForm(result);
      await reloadLanguage();tell("Dil tercihleriniz kaydedildi.");
    }catch{tell("Kayıt doğrulanamadı. Lütfen yeniden deneyin.")}
    finally{setBusy(false)}
  }
  if(!form)return <p role="status">{message||"Dil tercihleri yükleniyor…"} {message&&<button onClick={()=>reload(n=>n+1)}>Yeniden dene</button>}</p>;
  const changed=JSON.stringify(saved)!==JSON.stringify(form);
  return <form className={styles.panel} onSubmit={save}>
    <h2>Dil tercihleri</h2>
    {trial&&<p>Deneme · Bu seçim yalnızca bu hesapla açık sekmede geçerlidir. Profil kaydınız değişmez.</p>}
    <p>Okur katkıları, çevirisi varsa ana dilinizde gösterilir. Menü dilini ayrıca seçebilirsiniz. Kitabın baskı dili değişmez.</p>
    <fieldset disabled={busy} style={{border:0,padding:0,minWidth:0}}>
      <div className={styles.actions}>
        <label>Ana dilim <select required value={form.nativeLanguage} onChange={e=>edit({nativeLanguage:e.target.value,knownLanguages:form.knownLanguages.filter(n=>n!==e.target.value)})}>
          <option value="">Dil seçin</option>{names.map(n=><option key={n}>{n}</option>)}
        </select></label>
        <label>Menü dili <select value={form.siteLanguage} onChange={e=>edit({siteLanguage:e.target.value})}>
          {menus.map(n=><option key={n}>{n}</option>)}
        </select></label>
      </div>
      <h3>Bildiğim diğer diller</h3>
      <div className={styles.actions}>{names.filter(n=>n!==form.nativeLanguage).map(n=>{
        const yes=form.knownLanguages.includes(n);
        return <button type="button" key={n} aria-pressed={yes} onClick={()=>edit({knownLanguages:yes?form.knownLanguages.filter(x=>x!==n):[...form.knownLanguages,n]})}>{yes?"✓ ":""}{n}</button>
      })}</div>
      <div style={{marginTop:22}} className={styles.actions}>
        <button disabled={!changed||!form.nativeLanguage}>{busy?"Kaydediliyor…":trial?"Bu sekmede uygula":"Dilleri kaydet"}</button>
        <button type="button" disabled={!changed} onClick={()=>{setForm(saved);tell("")}}>Vazgeç</button>
      </div>
    </fieldset>
    <p role="status">{message}</p>
  </form>;
}
