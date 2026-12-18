"use client";
import {useState} from "react";
import {samples,tryCopy,trialUrl} from "../lib/sealPreview.mjs";
import CopyLinks from "./CopyLinks";

export default function SealPreview({lang,target,styles}) {
  const [state,setState]=useState({copies:[],message:""});
  const works=[...new Set(state.copies.map(copy=>copy.work))];
  return <section id="muhur-ekle" style={{...styles.card,scrollMarginTop:130}}>
    <h2 style={styles.cardTitle}>Mühür denemesi{target && " · "+target.title}</h2>
    <p style={styles.muted}>Bir örnek mühür seçin. Bu deneme hesabınızı etkilemez. Sayfayı yenilediğinizde sıfırlanır.</p>
    <div style={styles.actionRow}>
      {samples.map(sample=><button key={sample.label} style={styles.linkButton}
        onClick={()=>setState(old=>tryCopy(old.copies,sample,target?.id))}>{sample.label}</button>)}
    </div>
    <p role="status">{state.message}</p>
    {works.map(work=>{
      const copies=state.copies.filter(copy=>copy.work===work);
      return <div key={work} style={styles.notice}>
        <strong>{copies[0].label.split(" · ")[0]} · {copies.length} nüsha · Oy gücü ×4</strong>
        <ul>{copies.map(copy=><li key={copy.label}>
          <CopyLinks lang={lang} styles={styles} label={copy.label}
            copy={{workId:work,language:copy.lang,editionId:work+"-"+copy.lang,verified:true}}/>
        </li>)}</ul>
      </div>;
    })}
    <div style={styles.actionRow}>
      <a href={trialUrl(state.copies)} target="_blank" rel="noopener noreferrer" style={{...styles.linkButton,background:"#155844",color:"white"}}>Bu seçimle oy gücünü dene ↗</a>
      {works.length>0 && <button style={styles.linkButton} onClick={()=>setState({copies:[],message:"Deneme sıfırlandı."})}>Sıfırla</button>}
    </div>
    {target && <p><a href={"/"+lang+"/profile?sekme=kitaplik#muhur-ekle"}>Tüm örnekleri dene</a></p>}
  </section>;
}
