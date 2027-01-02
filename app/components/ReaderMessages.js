"use client";
import {useEffect,useRef,useState} from "react";
import {readerHeaders} from "../lib/readerReplies.mjs";
import s from "./readerMessages.module.css";

export default function ReaderMessages({userId,sessionId,name,peer}){
 const dialog=useRef(null),pending=useRef(null),key=useRef(null);
 const [items,show]=useState([]),[more,older]=useState(false),[draft,edit]=useState("");
 const [notice,tell]=useState(""),[busy,lock]=useState(false),[ready,allow]=useState(false);
 useEffect(()=>()=>pending.current?.abort(),[]);
 function clear(){
  pending.current?.abort();pending.current=null;
  show([]);older(false);allow(false);lock(false);tell("");
 }
 async function run(send=false,before=null){
  if(pending.current||!dialog.current?.open)return;
  const ctrl=new AbortController();
  pending.current=ctrl;lock(true);tell("");
  async function request(payload){
   const res=await fetch("/api/reader-messages",{method:"POST",cache:"no-store",signal:ctrl.signal,
    headers:{"Content-Type":"application/json",...readerHeaders(userId,sessionId)},
    body:JSON.stringify({...payload,peer})});
   if(!res.ok)throw Error(String(res.status));
   return res.json();
  }
  let sent=false;
  try{
   if(send){
    if(!ready||!draft.trim())return;
    key.current??=crypto.randomUUID();
    const result=await request({operation:"send",request:key.current,body:draft});
    if(ctrl.signal.aborted)return;
    if(!result?.id)throw Error();
    sent=true;key.current=null;edit("");
   }
   const page=await request({operation:"list",before});
   if(ctrl.signal.aborted)return;
   if(!Array.isArray(page?.items))throw Error();
   show(prev=>before?[...page.items,...prev]:page.items);
   older(page.more===true);allow(true);
  }catch(error){
   if(ctrl.signal.aborted)return;
   show([]);older(false);allow(false);
   tell(error.message==="403"?"Yazışmaya erişilemiyor. Arkadaşlık durumunu kontrol et.":
    sent?"Mesaj gönderildi. Listeyi yenile.":send?"Gönderim doğrulanamadı. Tekrar denemeden önce listeyi yenile.":"Mesajlar yüklenemedi. Tekrar dene.");
  }finally{if(pending.current===ctrl){pending.current=null;lock(false)}}
 }
 return <>
  <button type="button" onClick={()=>{dialog.current.showModal();run()}}>Özel mesaj</button>
  <dialog ref={dialog} className={s.box} aria-label="Özel yazışma" onClose={e=>{
    if(e.target===e.currentTarget&&!e.currentTarget.open)clear();
  }} onCancel={e=>{if(busy)e.preventDefault()}}>
   <header><strong>{name||"Arkadaşın"} · Özel mesajlar</strong>
    <button type="button" onClick={()=>{clear();dialog.current.close()}}>Kapat</button></header>
   <button type="button" disabled={busy} onClick={()=>run()}>Yenile</button>
   {more&&items.length>0&&<button type="button" disabled={busy} onClick={()=>run(false,items[0].id)}>Daha eski mesajlar</button>}
   <div role="log" aria-label="Yazışma">
    {items.map(m=><div key={m.id} className={s.item} data-mine={m.mine}>
     <small>{m.mine?"Sen":name||"Arkadaşın"} · {new Date(m.created_at).toLocaleString("tr-TR")}</small>
     <div>{m.body}</div></div>)}
    {ready&&!items.length&&<p>Henüz mesaj yok.</p>}
   </div>
   <div role="status">{busy?"İşlem sürüyor…":notice}</div>
   {ready&&<div>
    <textarea aria-label="Özel mesaj metni" rows={3} maxLength={4000} disabled={busy} value={draft}
     onChange={e=>{key.current=null;edit(e.target.value)}} placeholder="Mesajını yaz…"/>
    <button type="button" disabled={busy||!draft.trim()} onClick={()=>run(true)}>Mesajı gönder</button>
   </div>}
  </dialog>
 </>;
}
