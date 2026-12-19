"use client";
import {useEffect,useRef,useState} from "react";
import {adminEditionLabel} from "../lib/catalogDraft.mjs";
import {languageNames} from "../lib/classicLabels";

export default function SealIssuer(){
  const [editions,setEditions]=useState(null);
  const [canIssue,allow]=useState(false);
  const [selected,setSelected]=useState("");
  const [code,setCode]=useState("");
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const request=useRef(null);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/admin/create-seal",{signal:controller.signal}).then(async result=>{
      if(result.status===403)return;
      if(!result.ok)throw Error();
      const data=await result.json();
      if(!controller.signal.aborted){setEditions(data.editions);allow(data.canIssue===true)}
    }).catch(()=>{if(!controller.signal.aborted)setNotice("Baskılar yüklenemedi. Sayfayı yenileyin.")});
    return ()=>controller.abort();
  },[]);
  async function issue(){
    if(!canIssue||!chosen||busy||code)return;
    setBusy(true);
    setNotice("");
    try{
      request.current??=crypto.randomUUID();
      const result=await fetch("/api/admin/create-seal",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({edition:selected,requestId:request.current})});
      const data=await result.json();
      if(!result.ok){setNotice(data.error);return}
      setCode(data.code);
    }catch{setNotice("İşlem doğrulanamadı. Aynı baskı için yeniden deneyin.")}
    finally{setBusy(false)}
  }
  const chosen=editions?.find(e=>e.id===selected);
  if(!editions)return notice?<p>{notice}</p>:null;
  return <details style={{background:"#fffefa",color:"#153931",padding:18,marginBlock:16,borderRadius:12}}>
    <summary style={{cursor:"pointer"}}>Nüsha mührü oluştur</summary>
    <p>Her kod, seçtiğiniz baskının tek bir nüshasını bir üyenin hesabına bağlar.</p>
    <label>Baskı <select style={{maxWidth:"100%"}} disabled={busy||!!code} value={selected} onChange={event=>{
      setSelected(event.target.value);request.current=null;setNotice("");
    }}>
      <option value="">Eser ve baskı seçin</option>
      {editions.map(e=><option value={e.id} key={e.id}>{adminEditionLabel(e,languageNames)}</option>)}
    </select></label>
    {chosen&&<p style={{overflowWrap:"anywhere"}} aria-live="polite">Seçilen baskı <strong>{adminEditionLabel(chosen,languageNames)}</strong></p>}
    {!canIssue&&<p>Bu önizlemede mühür oluşturma kapalı. Baskıları inceleyebilirsiniz.</p>}
    {!code && <button disabled={!canIssue||!chosen||busy} onClick={issue}>{busy?"Oluşturuluyor…":"Mühür oluştur"}</button>}
    {code && <div>
      <p style={{overflowWrap:"anywhere"}}><code>{code}</code></p>
      <button onClick={async()=>{try{await navigator.clipboard.writeText(code);setNotice("Kopyalandı.")}catch{setNotice("Kodu seçip kopyalayın.")}}}>Kodu kopyala</button>
      <button onClick={()=>{request.current=null;setCode("");setNotice("");setSelected("")}}>Başka nüsha seç</button>
    </div>}
    <p role="status">{notice}</p>
  </details>;
}
