"use client";
import {readerHeaders} from "../lib/readerReplies.mjs";
import {useEffect,useState,useRef} from "react";
import {takePassage,selectionSlot,translationStart} from "../lib/passageDraft.mjs";
import {watchTranslationShelf,blank,readShelf,saveVersion,draftFile,importDraft,draftOperations} from "../lib/translationShelf.mjs";
import {SignInButton,useAuth} from "@clerk/nextjs";
import styles from "../[lang]/books/katalog.module.css";

import {translationGroups,readTranslations,compareTranslations,comparisonPage,savedComparisonId} from "../lib/translationGroups.mjs";
import SealReturn from "./SealReturn";

export default function BookTranslationDraft(props){
  return <TranslationEditor key={JSON.stringify([props.storageKey,props.edition,!!props.trial])} {...props}/>;
}

function TranslationEditor({storageKey,title,edition,sealUrl,bookSlug,trial=false}){
  const [compare,setCompare]=useState(false);
  const [anchor,setAnchor]=useState(null);
  const heading=useRef(null);
  const comparisonTarget=useRef(null);
  const savedButton=useRef(null);
  const [filter,setFilter]=useState("");
  const {isLoaded,isSignedIn,userId,sessionId}=useAuth();
  const member=userId||null;
  const [needsSeal,setNeedsSeal]=useState(false);
  const [review,setReview]=useState(false);
  const [shared,setShared]=useState("");
  const [items,setItems]=useState(null);
  const [revision,setRevision]=useState(0);
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    readTranslations(edition,controller.signal)
      .then(items=>{
        if(!controller.signal.aborted)setItems(items);
      }).catch(()=>{if(!controller.signal.aborted)setItems(false)});
    return ()=>controller.abort();
  },[edition,revision]);
  const [operations]=useState(draftOperations);
  useEffect(()=>{
    setBusy(false);
    setReview(false);
    setNeedsSeal(false);
    return operations.cancel;
  },[operations,member,edition,isLoaded,sessionId]);
  async function share(){
    if(!isLoaded || owner!==member || trial || !review || busy || !isSignedIn || !draft || shared===JSON.stringify(draft))return;
    const signal=operations.start();
    setBusy(true);
    setMessage("");
    try{
      const response=await fetch("/api/book-translations",{
        signal,method:"POST",headers:{...readerHeaders(userId,sessionId),"Content-Type":"application/json"},body:JSON.stringify({...draft,edition,member})
      });
      const data=await response.json();
      if(signal.aborted)return;
      setNeedsSeal(response.status===403);
      if(!response.ok){setMessage(data.error || "Öneri kaydedilemedi.");return}
      setShared(JSON.stringify(draft));
      setReview(false);
      setMessage("Öneriniz Çeviriler bölümünde yer alıyor.");
      setRevision(n=>n+1);
    }catch{if(!signal.aborted)setMessage("Gönderim doğrulanamadı. Tekrar deneyebilirsiniz.")}
    finally{if(!signal.aborted)setBusy(false)}
  }
  const [draft,setDraft]=useState(null);
  const [incoming,setIncoming]=useState(null);
  const [versions,setVersions]=useState([]);
  const [owner,setOwner]=useState(undefined);
  const [current,setCurrent]=useState("");
  const initialized=useRef(null);
  const [message,setMessage]=useState("");
  useEffect(()=>{
    if(!isLoaded||initialized.current?.key===storageKey&&initialized.current.member===member)return;
    const fromGuest=initialized.current?.key===storageKey&&initialized.current.member===null&&member;
    initialized.current={key:storageKey,member};
    setOwner(member);
    setCompare(false);setFilter("");setAnchor(null);
    let rows=[];
    try{rows=readShelf(localStorage,storageKey,member)}catch{}
    setVersions(rows);
    setReview(false);setNeedsSeal(false);setShared("");setMessage("");
    if(fromGuest && draft && (draft.source||draft.translation||draft.section)){
      setCurrent("");
      setMessage("Açık metin korundu. Hesabınıza ait yerel kopyayı saklamak için kaydedin.");
      return;
    }
    let passage=null;
    const version=location.hash.match(/^#taslak-([a-f0-9-]{36})$/)?.[1];
    if(version){
      const selected=rows.find(r=>r.id.endsWith(":"+version));
      setCurrent(selected?.id||"");setDraft(selected?.draft||blank());setIncoming(null);
      if(!selected)setMessage("Bu sürüm burada bulunamadı. Aynı hesap ve tarayıcıyla açın.");
      requestAnimationFrame(()=>document.getElementById("ceviri-yaz")?.scrollIntoView({block:"start"}));
      return;
    }
    if(location.hash==="#ceviri-yaz"){
      try{passage=takePassage(sessionStorage,edition,selectionSlot(edition,true,member,sessionId))}
      catch{setMessage("Seçim okunamadı. Metni okuma sayfasından yeniden seçin.")}
      requestAnimationFrame(()=>document.getElementById("ceviri-yaz")?.scrollIntoView({block:"start"}));
    }
    const found=passage&&rows.find(r=>r.draft.section===passage.section&&r.draft.source===passage.quote);
    const saved=found||rows[0];
    const start=translationStart(saved?.draft||blank(),passage);
    setCurrent(saved?.id||"");
    setDraft(start.draft);
    setIncoming(start.incoming||null);
  },[storageKey,edition,isLoaded,member,sessionId]);
  useEffect(()=>{
    if(!isLoaded||owner!==member)return;
    return watchTranslationShelf(window,document,storageKey,member,current,(rows,removed)=>{
      if(!rows){
        setMessage("Kayıtlı taslaklar okunamadı. Açık metninizi dosya olarak indirebilirsiniz.");
        return;
      }
      setVersions(rows);
      if(removed){
        setCurrent("");setReview(false);setAnchor(null);
        setMessage("Bu sürüm artık cihazda kayıtlı değil. Açık metin korundu. İsterseniz yeni bir kopya kaydedin.");
      }
    });
  },[storageKey,member,owner,current,isLoaded]);
  function switchDraft(id){
    const selected=versions.find(r=>r.id===id);
    const original=versions.find(r=>r.id===current)?.draft||blank();
    if(JSON.stringify(original)!==JSON.stringify(draft)&&!window.confirm("Kaydedilmemiş değişikliklerden vazgeçilsin mi?"))return;
    setCurrent(id);setDraft(selected?.draft||blank());setReview(false);setMessage("");setNeedsSeal(false);
  }
  function download(){
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([draftFile(edition,draft)],{type:"application/json"}));
    link.download="kevser-ceviri-"+edition+".json";
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000);
  }
  async function openFile(event){
    const file=event.target.files?.[0];
    event.target.value="";
    if(!file||!own||busy)return;
    if(file.size>200000){setMessage("Dosya bir çeviri taslağı için fazla büyük.");return}
    const signal=operations.start();
    setBusy(true);
    try{
      const next=importDraft(await file.text(),edition);
      if(signal.aborted)return;
      const original=versions.find(r=>r.id===current)?.draft||blank();
      if(JSON.stringify(original)!==JSON.stringify(draft)&&!window.confirm("Kaydedilmemiş değişikliklerden vazgeçip dosyayı açmak istiyor musunuz?"))return;
      setDraft(next);setCurrent("");setReview(false);setNeedsSeal(false);
      setMessage("Dosya açıldı. Bu tarayıcıda saklamak için taslağı kaydedin.");
    }catch(error){if(!signal.aborted)setMessage(error.message)}
    finally{if(!signal.aborted)setBusy(false)}
  }
  function save(event){
    event.preventDefault();
    if(!own||!draft||incoming||busy)return;
    try{
      const row=saveVersion(localStorage,storageKey,member,draft);
      if(!row){setMessage("Önce bir bölüm veya metin girin.");return}
      setCurrent(row.id);setVersions(readShelf(localStorage,storageKey,member));
      setMessage("Taslak bu cihazda kaydedildi.");
    }catch{setMessage("Taslak kaydedilemedi. Metninizi sayfadan ayrılmadan kopyalayın.")}
  }
  const own=isLoaded && owner===member && (isSignedIn?!!member:!member);
  const savedId=own&&!incoming?savedComparisonId(versions,current,draft):null;
  function compareSaved(){
    if(!savedId)return;
    setCompare(true);setFilter("");setAnchor(savedId);
    requestAnimationFrame(()=>{
      comparisonTarget.current?.focus({preventScroll:true});
      comparisonTarget.current?.scrollIntoView({block:"start"});
    });
  }
  const groups=translationGroups(edition,Array.isArray(items)?items:[],own&&compare?versions:[]);
  const languages=[...new Set(groups.flatMap(g=>g.rows.map(r=>r.language.trim())))];
  const active=languages.includes(filter)?filter:"";
  const matches=active?compareTranslations(groups,active,""):groups;
  const part=comparisonPage(matches,anchor);
  function move(id){
    setAnchor(id);
    heading.current?.focus({preventScroll:true});
    heading.current?.scrollIntoView({block:"start"});
  }
  const pages=part.pages>1&&<nav aria-label="Çeviri sayfaları" style={{display:"flex",alignItems:"center",gap:12,flexWrap:"wrap",marginBlock:16}}>
    <button type="button" disabled={!part.previous} onClick={()=>move(part.previous)}>← Önceki</button>
    <span aria-live="polite">{part.page+1} / {part.pages} · {matches.length} kaynak metin</span>
    <button type="button" disabled={!part.next} onClick={()=>move(part.next)}>Sonraki →</button>
  </nav>;
  return <section className={styles.paper} aria-labelledby="translation-title">
    <h2 ref={heading} tabIndex={-1} style={{scrollMarginTop:120}} id="translation-title">{title} · Çeviriler</h2>
    {items===false && <button onClick={()=>setRevision(n=>n+1)}>Çevirileri yeniden yükle</button>}
    {own && versions.length>0 && <label><input type="checkbox" checked={compare} onChange={e=>{setCompare(e.target.checked);setFilter("");setAnchor(null)}}/> Kayıtlı taslaklarımı karşılaştırmaya kat</label>}
    {own && compare && <p>Yalnızca bu cihazda görebileceğiniz, tüm alanları dolu taslaklar eklenir. Aynı bölüm ve kaynak metne ait çeviriler yan yana gösterilir.</p>}
    {languages.length>1 && <label>Çeviri dili <select value={active} onChange={e=>{setFilter(e.target.value);setAnchor(null)}}>
      <option value="">Tüm diller</option>{languages.map(l=><option key={l}>{l}</option>)}
    </select></label>}
    {items?.length===0 && <p>Bu baskıda henüz yayımlanmış çeviri önerisi yok.</p>}
    {items===null&&<p role="status">Çeviri önerileri yükleniyor…</p>}
    {pages}
    {part.rows.map(group=>{
      const rows=group.rows;
      const targeted=rows.some(row=>row.local&&row.id===savedId);
      return rows.length>0 && <article key={group.key} ref={targeted?comparisonTarget:null} tabIndex={-1} style={{overflowWrap:"anywhere",marginBlock:"1.5rem",scrollMarginTop:120}}>
        <h3 dir="auto">{group.section}</h3>
        {targeted&&<button type="button" onClick={()=>savedButton.current?.focus()}>Taslağa dön ↓</button>}
        <details open={targeted||rows.length>1}><summary>Kaynak metin</summary><p dir="auto" style={{whiteSpace:"pre-wrap"}}>{group.source}</p></details>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,17rem),1fr))",gap:12}}>
          {rows.map(item=><div key={item.id} style={{background:item.local?"#fff6dc":"#edf6f1",padding:16,borderRadius:12,color:"#183f36"}}>
            <strong><bdi>{item.language}</bdi> · {item.local?(item.id===savedId?"Seçili taslağım":"Özel taslağım"):"Okur önerisi"}</strong>
            <p dir="auto" style={{whiteSpace:"pre-wrap"}}>{item.translation}</p>
          </div>)}
        </div>
      </article>;
    })}
    {pages}
    <h3 id="ceviri-yaz" style={{scrollMarginTop:120}}>Çeviri öner</h3>
    {own && <>
    {incoming&&<aside style={{background:"#f6f0dd",padding:18,borderRadius:12,overflowWrap:"anywhere"}}>
      <strong>Bu baskı için kayıtlı bir taslağınız var.</strong>
      <p>Kayıtlı taslak · {draft.section||"Bölüm belirtilmedi"}</p>
      <blockquote dir="auto">{(draft.source||draft.translation).slice(0,180)}</blockquote>
      <p>Yeni seçim · {incoming.section}</p>
      <blockquote dir="auto">{incoming.source.slice(0,180)}</blockquote>
      <p>Yeni seçim ayrı bir taslak olarak kaydedilir. Eski taslağınız korunur.</p>
      <button onClick={()=>setIncoming(null)}>Kayıtlı taslağa devam et</button>{" "}
      <button onClick={()=>{setDraft(incoming);setIncoming(null);setCurrent("");setMessage("Yeni seçim henüz kaydedilmedi.")}}>Yeni seçimle başla</button>
    </aside>}
    <p>Değişen metinler bu tarayıcıya ayrı kopyalar olarak kaydedilir. {member?"Önceki ortak taslaklar misafir bölümünde kalır.":"Misafir taslakları bu tarayıcıyı kullanan diğer misafirlere de görünür."} Paylaştığınızda kaynak metin ve çeviri tüm okurlara görünür.</p>
    <form hidden={!!incoming} style={incoming?{display:"none"}:undefined} onSubmit={save} className={styles.reader}>
      <label>Bu baskıdaki taslaklarım ({versions.length}){" "}
        <select value={current} disabled={busy} style={{maxWidth:"100%"}} onChange={e=>switchDraft(e.target.value)}>
          <option value="">Yeni taslak</option>
          {versions.map(({id,time,draft:d})=><option key={id} value={id}>
            {(d.section||d.source||d.translation).slice(0,55)} · {d.language} · {time?new Date(time).toLocaleString("tr-TR"):"Önceki kayıt"}
          </option>)}
        </select>
      </label>
      {[["section","Bölüm veya sayfa"],["language","Çeviri dili"],["source","Kaynak metin"],["translation","Çevirim"]].map(([key,label])=>{
        const props={value:draft?.[key]||"",disabled:!draft||busy,maxLength:key==="section"?200:key==="language"?60:12000,dir:"auto",onChange:e=>{setReview(false);setDraft({...draft,[key]:e.target.value});setMessage("Kaydedilmemiş değişiklik");}};
        return <label key={key}>{label}{key==="source"||key==="translation"?<textarea rows={5} {...props}/>:<input {...props}/>}</label>
      })}
      <button disabled={!draft||busy}>Taslağı kaydet</button>{" "}
      {savedId&&<button type="button" ref={savedButton} disabled={busy} onClick={compareSaved}>Bu taslağı karşılaştır ↑</button>}{" "}
      <button type="button" disabled={!draft||busy} onClick={download}>JSON olarak indir</button>{" "}
      <label>Bu baskının taslak dosyasını aç <input type="file" accept=".json,application/json" disabled={busy} onChange={openFile}/></label>
      {shared===JSON.stringify(draft) ? <span>Bu öneriyi paylaştınız.</span> :
        !review ? <button type="button" onClick={()=>setReview(true)} disabled={busy||!draft||Object.values(draft).some(v=>!v.trim())}>Paylaşmadan önce incele</button> :
        <section aria-label="Çeviri önizlemesi" style={{overflowWrap:"anywhere"}}>
          <h3>{title} · {draft.section} · {draft.language}</h3>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,16rem),1fr))",gap:"1rem"}}>
            <div><strong>Kaynak metin</strong><p dir="auto" style={{whiteSpace:"pre-wrap"}}>{draft.source}</p></div>
            <div><strong>Çevirim</strong><p dir="auto" style={{whiteSpace:"pre-wrap"}}>{draft.translation}</p></div>
          </div>
          {trial?<p>Önizlemede herkese açık paylaşım kapalı. Taslağı kaydedip yukarıdaki karşılaştırmaya ekleyebilirsiniz.</p>:<>
          <p>Bu öneri kitabın Çeviriler sekmesinde tüm okurlara görünür. Paylaşmak için kitabın mührü gerekir.</p>
          {needsSeal && <SealReturn member={userId} sessionId={sessionId} slug={bookSlug} url={sealUrl} required={needsSeal}
            busy={busy} setRequired={setNeedsSeal} setMessage={setMessage}/>}
          {isLoaded && !isSignedIn ? <SignInButton mode="modal"><button type="button">Paylaşmak için giriş yap</button></SignInButton> :
            <button type="button" onClick={share} disabled={!isLoaded||busy}>{busy?"Paylaşılıyor…":"Öneriyi herkese açık paylaş"}</button>}
          </>}
          {" "}<button type="button" disabled={busy} onClick={()=>setReview(false)}>Önizlemeyi kapat</button>
        </section>}
      <p role="status">{message}</p>
    </form>
    </>}
  </section>
}
