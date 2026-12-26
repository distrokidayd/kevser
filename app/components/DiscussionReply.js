"use client";
import {readerHeaders} from "../lib/readerReplies.mjs";
import {useAuth} from "@clerk/nextjs";
import {replyAttempts,checkedReply,replyMetadata,editReplyMetadata,replyKey,replySnapshot,saveReply,readReply,forgetReply} from "../lib/replyBackup.mjs";
import ReplyCapture from "./ReplyCapture";
import {languageNames} from "../lib/classicLabels";
import {languageCode} from "../lib/readingLanguage.mjs";
import {useLanguage} from "../context/LanguageContext";
import {replyPages} from "../lib/replyPages.mjs";
import s from "./discussionReply.module.css";
import {useState,useRef,useLayoutEffect} from "react";

export default function DiscussionReply(props){
  const {userId,sessionId,isLoaded}=useAuth();
  if(!isLoaded||!userId)return null;
  return <ReplyForm {...props} userId={userId} sessionId={sessionId} key={JSON.stringify([userId,sessionId,props.contributionId,props.rootId])}/>;
}
function ReplyForm({userId,sessionId,contributionId,onSaved,rootId,allowed=true,mediaEnabled=false}){
  const key=replyKey(userId,contributionId,rootId);
  const [recording,setRecording]=useState(false),[backupNote,note]=useState("");
  const dialog=useRef(null);
  const [attempts]=useState(replyAttempts);
  const pending=useRef(null);
  useLayoutEffect(()=>()=>pending.current?.abort(),[]);
  const [text,setText]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const {readingLanguage,loadingLanguage}=useLanguage();
  const [drafts,setDrafts]=useState({});
  const [active,setActive]=useState(false),[mode,setMode]=useState("text"),[page,setPage]=useState(null);
  const fields=replyMetadata(drafts,mode);
  function edit(change){setDrafts(prev=>editReplyMetadata(prev,mode,change))}
  const [files,keep]=useState({});
  const language=fields.language||languageCode(readingLanguage,languageNames)||"tr";
  const pages=page===null?[]:replyPages(text);
  const kind=rootId?"Yanıta yanıt":"Yanıt";
  function update(name,value){note("");edit(prev=>({...prev,[name]:value}));setError("")}
  function backup(){
    try{
      if(sessionStorage.getItem(key)&&!window.confirm("Bu yanıta ait kayıtlı taslak değiştirilsin mi?"))return;
      saveReply(sessionStorage,key,{text,...fields,language});
      note("Yazı ve başlık bilgileri bu sekmeye kaydedildi. Sekme kapanınca taslak silinir.");
    }catch{note("Taslak kaydedilemedi. Yazınızı kapatmadan önce kopyalayın.")}
  }
  function restore(){
    try{
      const draft=readReply(sessionStorage,key,languageNames);
      if(!draft){note("Bu yanıt için kayıtlı taslak yok.");return}
      if((text||fields.title||fields.summary||fields.language)&&!window.confirm("Formdaki yazı kayıtlı taslakla değiştirilsin mi?"))return;
      const {text:body,...meta}=draft;
      setText(body);edit(meta);setPage(null);setError("");note("Taslak açıldı.");
    }catch{note("Taslak okunamadı. Formdaki yazı korunuyor.")}
  }
  function removeBackup(){
    try{
      const raw=sessionStorage.getItem(key);
      if(!raw){note("Kayıtlı taslak yok.");return}
      if(window.confirm("Bu yanıta ait taslak silinsin mi?"))note(forgetReply(sessionStorage,key,raw)?"Taslak silindi.":"Taslak değişti. Silinmedi.");
    }catch{note("Taslak silinemedi.")}
  }
  async function submitMedia(){
    if(!allowed||!mediaEnabled||!files[mode]||busy||recording||loadingLanguage)return;
    if(pending.current)return;
    const controller=new AbortController();
    pending.current=controller;
    const {signal}=controller;
    setBusy(true);setError("");
    try{
      const requestId=attempts.id(mode,files[mode],fields,language);
      const form=new FormData();
      form.set("member",userId);form.set("main",contributionId);
      if(rootId)form.set("root",rootId);
      form.set("request",requestId);
      form.set("title",fields.title);form.set("summary",fields.summary);
      form.set("language",language);form.set("file",files[mode]);
      const res=await fetch("/api/reply-media",{method:"POST",signal,headers:{...readerHeaders(userId,sessionId),"x-kevser-media":"reply"},body:form});
      const result=checkedReply(signal,res,await res.json());
      if(!result)return;
      if(!result.ok){setError(result.error);return}
      attempts.confirmed(mode);keep(prev=>({...prev,[mode]:null}));edit(null);
      try{await onSaved(result.thread_id);dialog.current?.close()}
      catch{setError("Kaydedildi. Listeyi yenileyin.")}
    }catch{if(!signal.aborted)setError("Kayıt doğrulanamadı. Yanıtları kontrol edin.")}
    finally{pending.current=null;if(!signal.aborted)setBusy(false)}
  }
  async function submit(event){
    event.preventDefault();
    if(mode!=="text"||loadingLanguage||!allowed||busy || !text.trim())return;
    if(pending.current)return;
    const controller=new AbortController();
    pending.current=controller;
    const {signal}=controller;
    setBusy(true);
    setError("");
    try{
      const requestId=attempts.id(mode,text,fields,language);
      const response=await fetch("/api/reply-discussion",{
        method:"POST",signal,headers:{...readerHeaders(userId,sessionId),"Content-Type":"application/json"},
        body:JSON.stringify({member:userId,contribution_id:contributionId,root_reply_id:rootId,content:text,fields:{...fields,language},request_id:requestId})
      });
      const result=checkedReply(signal,response,await response.json());
      if(!result)return;
      if(!result.ok){setError(result.error);return}
      try{forgetReply(sessionStorage,key,replySnapshot(key,{text,...fields,language}))}catch{}
      note("");setText("");edit({title:"",summary:"",language:""});setPage(null);
      attempts.confirmed(mode);
      try{
        await onSaved(result.thread_id);
        dialog.current?.close();
      }catch{setError("Yanıt kaydedildi. Görmek için sayfayı yenileyin.")}
    }catch{if(!signal.aborted)setError("Gönderim doğrulanamadı. Tekrar deneyin.")}
    finally{pending.current=null;if(!signal.aborted)setBusy(false)}
  }
  return <>
    <button type="button" style={{background:"#244f96",color:"white",padding:"10px 14px",borderRadius:10,border:0,cursor:"pointer"}}
      onClick={()=>{setActive(true);dialog.current.showModal()}}>Yanıtla</button>
    <dialog className={s.panel} ref={dialog} aria-label={kind} onCancel={e=>{if(busy||recording)e.preventDefault()}}
      onClose={()=>{setActive(false);setPage(null)}}>
      <header><strong>{kind}</strong><button type="button" disabled={busy||recording} onClick={()=>dialog.current.close()}>Kapat ×</button></header>
      {!allowed?<p role="alert">Bu dizide yalnızca ilk yorum sahibi ve ilk yanıt sahibi yanıt verebilir.</p>:
      active&&<form onSubmit={submit}>
        <nav>{[["text","Yazı"],["video","Görüntü aktarımı"],["audio","Ses"]].map(([id,label])=>
          <button key={id} disabled={busy||recording} type="button" aria-pressed={mode===id} onClick={()=>{setMode(id);setPage(null);setError("")}}>{label}</button>)}</nav>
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
        {mode!=="text"?<fieldset disabled={busy}><ReplyCapture mediaEnabled={mediaEnabled} key={mode} kind={mode} onRecording={setRecording} file={files[mode]} save={file=>{keep(prev=>({...prev,[mode]:file}))}}/></fieldset>:
          page===null?<label>Yanıt metni<textarea dir="auto" rows={15} placeholder="Yanıtınızı yazın…" value={text} disabled={busy}
            onChange={e=>{note("");setText(e.target.value);setError("")}}/></label>:
          <article dir="auto"><h3>{fields.title}</h3><em>{fields.summary}</em><p key={page} tabIndex={0} style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",overflowY:"auto",maxHeight:"40dvh"}}>{pages[page]}</p>
          <button type="button" aria-label="Önceki sayfa" disabled={!page} onClick={()=>setPage(page-1)}>←</button> <span aria-live="polite">{page+1} / {pages.length}</span> <button type="button" aria-label="Sonraki sayfa" disabled={page+1>=pages.length} onClick={()=>setPage(page+1)}>→</button></article>}
        {mode==="text"&&key&&<div style={{marginTop:10}}>
          <button type="button" disabled={busy||loadingLanguage||!(text||fields.title||fields.summary)} onClick={backup}>Taslağı kaydet</button>
          <button type="button" disabled={busy} onClick={restore}>Taslağı aç</button>
          <button type="button" disabled={busy} onClick={removeBackup}>Taslağı sil</button>
          <div role="status"><small>{backupNote||"Yazılı taslak yalnızca bu tarayıcı sekmesinde saklanır."}</small></div>
        </div>}
        {error&&<p role="alert">{error}</p>}
        </section></div>
        {mode!=="text"&&mediaEnabled&&<footer><button type="button" disabled={busy||recording||loadingLanguage||!files[mode]} onClick={submitMedia}>{busy?"Gönderiliyor…":mode==="audio"?"Sesli yanıtı gönder":"Görüntülü yanıtı gönder"}</button></footer>}
        {mode==="text"&&<footer><button type="button" disabled={busy||!text.trim()} onClick={()=>setPage(page===null?0:null)}>{page===null?"Önizle":"Düzenle"}</button>
          <button type="submit" disabled={busy||loadingLanguage||!text.trim()}>{busy?"Gönderiliyor…":"Yazılı yanıtı gönder"}</button></footer>}
      </form>}
    </dialog>
  </>;
}
