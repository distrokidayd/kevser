"use client";
import {useEffect,useState} from "react";
import {replyPages} from "../lib/replyPages.mjs";
import {kinds} from "../lib/commentDrafts.mjs";
import {sampleCard,sampleKeyFor,readEntries,addEntry} from "../lib/sampleContributions.mjs";
import styles from "./popularSample.module.css";

export default function SampleContributions({sample,editionKey,member,ready,translation,onNotes,editorKey,visible}){
  const key=sampleKeyFor(sample,member,translation);
  const [rows,setRows]=useState(null);
  const [kind,setKind]=useState(translation?"":"Yorum");
  const [title,setTitle]=useState("");
  const [summary,setSummary]=useState("");
  const [section,setSection]=useState("");
  const [preview,setPreview]=useState(null);
  const [page,setPage]=useState(0);
  const [text,setText]=useState("");
  const [message,notify]=useState("");
  useEffect(()=>{
    if(!translation&&ready)onNotes({key:editorKey,rows:(rows||[]).map(row=>sampleCard(row,editionKey))});
  },[rows,editorKey,editionKey,ready,translation,onNotes]);
  useEffect(()=>{
    if(!ready||!visible)return;
    function load(){
      try{setRows(readEntries(sessionStorage,key))}
      catch{setRows(null);notify("Bu sekmedeki kayıtlar okunamadı.")}
    }
    load();
    window.addEventListener("pageshow",load);
    if(["#kitap-bolumleri","#katki-yaz","#ceviri-yaz"].includes(location.hash))
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    return ()=>window.removeEventListener("pageshow",load);
  },[ready,key,visible]);
  function save(event){
    event.preventDefault();
    if(!rows||!text.trim()||!kind.trim())return;
    try{
      setRows(addEntry(sessionStorage,key,{kind,text,section,title,summary},translation));
      setText("");setSection("");setTitle("");setSummary("");setPreview(null);
      notify(translation?"Çeviri bu sekmede kaydedildi.":"Katkı bu sekmede kaydedildi.");
    }catch{notify("Kayıt başarısız. Metninizi kopyalayıp saklayın.")}
  }
  return <div className={styles.contributions}>
    <h2>{translation?"Çeviriler":"Hızlı örnek kart oluştur"}</h2>
    {!translation&&<p>Kaydettiğiniz yazı yukarıdaki “Örnek katkılarım” bölümünde bir kart olarak görünür. Ayrıntılı formdaki taslağınız ayrı tutulur.</p>}
    <small>Önizleme · Yazdıklarınızı yalnızca siz bu sekmede görebilirsiniz. Sekme kapandığında kayıtlar silinir.</small>
    <form onSubmit={save} onChange={()=>notify("")}>
      <div className={styles.fields}>
        <label>{translation?"Çeviri dili":"Katkı türü"}
          {translation?<input required maxLength={60} placeholder="Örn. English" value={kind} onChange={e=>setKind(e.target.value)}/>:
            <select value={kind} onChange={e=>setKind(e.target.value)}>{kinds.map(k=><option key={k}>{k}</option>)}</select>}
        </label>
        <label>Bölüm veya sayfa (isteğe bağlı)
          <input maxLength={100} value={section} onChange={e=>setSection(e.target.value)} placeholder="Örn. 2. sayfa"/>
        </label>
      </div>
      {!translation&&<div className={styles.fields}>
        <label>Başlık · {title.length}/60
          <input maxLength={60} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Boş bırakırsanız metnin başı kullanılır"/>
        </label>
        <label>Kısa açıklama · {summary.length}/140
          <input maxLength={140} value={summary} onChange={e=>setSummary(e.target.value)} placeholder="Kartta görünecek açıklama"/>
        </label>
      </div>}
      <label>{translation?"Çeviriniz":"Yorum, şerh veya tahliliniz"}
        <textarea id={translation?"ceviri-yaz":"katki-yaz"} rows={5} required
          placeholder={sample[0]+(translation?" için çevirinizi yazın…":" hakkında yazın…")}
          value={text} onChange={e=>{setText(e.target.value);setPreview(null)}}/>
      </label>
      <div className={styles.shortcuts}>
        <button disabled={!rows||!kind.trim()||!text.trim()}>{translation?"Çeviriyi kaydet":kind==="Yorum"?"Yorumu kaydet":"Katkıyı kaydet"}</button>
        <button type="button" disabled={!text.trim()} aria-expanded={!!preview}
          onClick={()=>{setPage(0);setPreview(preview?null:replyPages(text,180))}}>
          {preview?"Önizlemeyi kapat":"Önizle"}
        </button>
        <small>{text.length.toLocaleString("tr-TR")} karakter</small>
      </div>
      {preview&&<article aria-label="Metin önizlemesi">
        <div className={styles.shortcuts}>
          <button type="button" disabled={!page} onClick={()=>setPage(page-1)}>← Önceki</button>
          <span aria-live="polite">Sayfa {page+1} / {preview.length}</span>
          <button type="button" disabled={page+1>=preview.length} onClick={()=>setPage(page+1)}>Sonraki →</button>
        </div>
        {title&&<h3>{title}</h3>}
        {summary&&<i>{summary}</i>}
        <p key={page} dir="auto" tabIndex={0} style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",maxHeight:"40vh",overflow:"auto"}}>{preview[page]}</p>
      </article>}
      <div role="status">{message}</div>
    </form>
    {rows?.length>0&&<h3>{translation?"Çevirilerim":"Katkılarım"} ({rows.length})</h3>}
    {rows?.map((row,i)=><article key={row.time+"-"+i}>
      <strong>{row.kind}{row.section?" · "+row.section:""}</strong>
      <small> · {new Date(row.time).toLocaleString("tr-TR")}</small>
      {row.title&&<h4>{row.title}</h4>}
      {row.summary&&<i>{row.summary}</i>}
      <p dir="auto" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{row.text}</p>
    </article>)}
  </div>;
}
