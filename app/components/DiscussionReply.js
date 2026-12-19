"use client";
import ReplyCapture from "./ReplyCapture";
import {languageNames} from "../lib/classicLabels";
import {languageCode} from "../lib/readingLanguage.mjs";
import {useLanguage} from "../context/LanguageContext";
import {replyPages} from "../lib/replyPages.mjs";
import s from "./discussionReply.module.css";
import {useState,useRef} from "react";

export default function DiscussionReply({contributionId,onSaved,rootId,allowed=true}){
  const dialog=useRef(null);
  const requestId=useRef(null);
  const [text,setText]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const {readingLanguage,loadingLanguage}=useLanguage();
  const [fields,edit]=useState({title:"",summary:"",language:""});
  const [active,setActive]=useState(false),[mode,setMode]=useState("text"),[page,setPage]=useState(null);
  const [files,keep]=useState({});
  const language=fields.language||languageCode(readingLanguage,languageNames)||"tr";
  const pages=page===null?[]:replyPages(text);
  const kind=rootId?"Yanıta yanıt":"Yanıt";
  function update(name,value){edit(prev=>({...prev,[name]:value}));requestId.current=null;setError("")}
  async function submit(event){
    event.preventDefault();
    if(mode!=="text"||loadingLanguage||!allowed||busy || !text.trim())return;
    setBusy(true);
    setError("");
    try{
      requestId.current??=crypto.randomUUID();
      const response=await fetch("/api/reply-discussion",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({contribution_id:contributionId,root_reply_id:rootId,content:text,fields:{...fields,language},request_id:requestId.current})
      });
      const result=await response.json();
      if(!result.ok){setError(result.error);return}
      setText("");edit({title:"",summary:"",language:""});setPage(null);
      requestId.current=null;
      try{
        await onSaved(result.thread_id);
        dialog.current?.close();
      }catch{setError("Yanıt kaydedildi. Görmek için sayfayı yenileyin.")}
    }catch{setError("Gönderim doğrulanamadı. Tekrar deneyin.")}
    finally{setBusy(false)}
  }
  return <>
    <button type="button" style={{background:"#244f96",color:"white",padding:"10px 14px",borderRadius:10,border:0,cursor:"pointer"}}
      onClick={()=>{setActive(true);dialog.current.showModal()}}>Yanıtla</button>
    <dialog className={s.panel} ref={dialog} aria-label={kind} onCancel={e=>{if(busy)e.preventDefault()}}
      onClose={()=>{setActive(false);setPage(null)}}>
      <header><strong>{kind}</strong><button type="button" disabled={busy} onClick={()=>dialog.current.close()}>Kapat ×</button></header>
      {!allowed?<p role="alert">Bu dizide yalnızca ilk yorum sahibi ve ilk yanıt sahibi yanıt verebilir.</p>:
      active&&<form onSubmit={submit}>
        <nav>{[["text","Yazı"],["video","Görüntü aktarımı"],["audio","Ses"]].map(([id,label])=>
          <button key={id} disabled={busy} type="button" aria-pressed={mode===id} onClick={()=>{setMode(id);setPage(null);setError("")}}>{label}</button>)}</nav>
        <div className={s.columns}>
        <fieldset disabled={busy}>
          <label>Katkı türü<input readOnly value={kind}/></label>
          <label>İlgili bölüm<input readOnly value={rootId?"İlgili yanıt":"Yoruma yanıt"}/></label>
          <label>Başlık · {fields.title.length}/60<input maxLength={60} value={fields.title} onChange={e=>update("title",e.target.value)}/></label>
          <label>Kısa açıklama · {fields.summary.length}/140<textarea rows={3} maxLength={140} value={fields.summary} onChange={e=>update("summary",e.target.value)}/></label>
          <label>Yanıtın dili<select disabled={loadingLanguage} value={language} onChange={e=>update("language",e.target.value)}>
            {Object.entries(languageNames).map(([code,name])=><option key={code} value={code}>{name}</option>)}
          </select></label>
        </fieldset>
        <section>
        {mode!=="text"?<ReplyCapture key={mode} kind={mode} file={files[mode]} save={file=>keep(prev=>({...prev,[mode]:file}))}/>:
          page===null?<label>Yanıt metni<textarea dir="auto" rows={15} placeholder="Yanıtınızı yazın…" value={text} disabled={busy}
            onChange={e=>{setText(e.target.value);requestId.current=null;setError("")}}/></label>:
          <article dir="auto"><h3>{fields.title}</h3><em>{fields.summary}</em><p style={{whiteSpace:"pre-wrap"}}>{pages[page]}</p>
          <button type="button" disabled={!page} onClick={()=>setPage(page-1)}>←</button> {page+1} / {pages.length} <button type="button" disabled={page+1>=pages.length} onClick={()=>setPage(page+1)}>→</button></article>}
        {error&&<p role="alert">{error}</p>}
        </section></div>
        {mode==="text"&&<footer><button type="button" disabled={busy||!text.trim()} onClick={()=>setPage(page===null?0:null)}>{page===null?"Önizle":"Düzenle"}</button>
          <button type="submit" disabled={busy||loadingLanguage||!text.trim()}>{busy?"Gönderiliyor…":"Yazılı yanıtı gönder"}</button></footer>}
      </form>}
    </dialog>
  </>;
}
