"use client";
import {useEffect,useState} from "react";
import {kinds} from "../lib/commentDrafts.mjs";
import {sampleKeyFor,readEntries,addEntry} from "../lib/sampleContributions.mjs";
import styles from "./popularSample.module.css";

export default function SampleContributions({sample,member,ready,translation,onNotes}){
  const key=sampleKeyFor(sample,member,translation);
  const [rows,setRows]=useState(null);
  const [kind,setKind]=useState(translation?"":"Yorum");
  const [section,setSection]=useState("");
  const [text,setText]=useState("");
  const [message,notify]=useState("");
  useEffect(()=>{
    if(!translation&&ready)onNotes({member,rows:(rows||[]).map(row=>({
      id:"demo-"+row.time,created_at:row.time,user_id:"Siz",type:row.kind,content:row.text
    }))});
  },[rows,member,ready,translation,onNotes]);
  useEffect(()=>{
    if(!ready)return;
    function load(){
      try{setRows(readEntries(sessionStorage,key))}
      catch{setRows(null);notify("Bu sekmedeki kayıtlar okunamadı.")}
    }
    load();
    window.addEventListener("pageshow",load);
    if(["#kitap-bolumleri","#katki-yaz"].includes(location.hash))
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    return ()=>window.removeEventListener("pageshow",load);
  },[ready,key]);
  function save(event){
    event.preventDefault();
    if(!rows||!text.trim()||!kind.trim())return;
    try{
      setRows(addEntry(sessionStorage,key,{kind,text,section},translation));
      setText("");setSection("");
      notify(translation?"Çeviri bu sekmede kaydedildi.":"Katkı bu sekmede kaydedildi.");
    }catch{notify("Kayıt başarısız. Metninizi kopyalayıp saklayın.")}
  }
  return <div className={styles.contributions}>
    <h2>{translation?"Çeviriler":"Şerh / Tahlil / Yorum Yaz"}</h2>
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
      <label>{translation?"Çeviriniz":"Yorum, şerh veya tahliliniz"}
        <textarea id={translation?"ceviri-yaz":"katki-yaz"} rows={5} required maxLength={5000}
          placeholder={sample[0]+(translation?" için çevirinizi yazın…":" hakkında yazın…")}
          value={text} onChange={e=>setText(e.target.value)}/>
      </label>
      <div className={styles.shortcuts}>
        <button disabled={!rows||!kind.trim()||!text.trim()}>{translation?"Çeviriyi kaydet":kind==="Yorum"?"Yorumu kaydet":"Katkıyı kaydet"}</button>
        <small>{text.length} / 5000</small>
      </div>
      <div role="status">{message}</div>
    </form>
    {rows?.length>0&&<h3>{translation?"Çevirilerim":"Katkılarım"} ({rows.length})</h3>}
    {rows?.map((row,i)=><article key={row.time+"-"+i}>
      <strong>{row.kind}{row.section?" · "+row.section:""}</strong>
      <small> · {new Date(row.time).toLocaleString("tr-TR")}</small>
      <p>{row.text}</p>
    </article>)}
  </div>;
}
