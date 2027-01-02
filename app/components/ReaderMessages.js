"use client";
import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {readerHeaders} from "../lib/readerReplies.mjs";
import {watchRoomVisibility} from "../lib/roomPrivacy.mjs";
import s from "./readerMessages.module.css";

const refreshWarning="Yazışma yenilenemedi. Son yüklenen iletiler gösteriliyor.";
const sendWarning="Gönderim doğrulanamadı. Tekrar denemeden önce listeyi yenile.";

export default function ReaderMessages({userId,sessionId,name,peer}){
 const dialog=useRef(null),pending=useRef(null),key=useRef(null);
 const [items,show]=useState([]),[more,older]=useState(false),[draft,edit]=useState("");
 const [notice,tell]=useState(""),[busy,lock]=useState(false),[ready,allow]=useState(false);
 const [open,toggle]=useState(false),[updates,announce]=useState(false);
 // undefined means no authorized page is visible. null is a loaded empty conversation.
 const latest=useRef(undefined);
 const log=useRef(null),position=useRef(null);
 useLayoutEffect(()=>{
  const box=log.current,saved=position.current;
  position.current=null;
  if(!box||!saved)return;
  if(saved.anchor?.isConnected){
   box.scrollTop+=saved.anchor.getBoundingClientRect().top-saved.top;
  }else box.scrollTop=box.scrollHeight;
 },[items]);
 useEffect(()=>{
  if(!open)return;
  let timer;
  const unwatch=watchRoomVisibility(document,window,visible=>{
   clearInterval(timer);
   if(!visible){clear();return}
   run();
   timer=setInterval(()=>run(false,null,true),15000);
  });
  return ()=>{unwatch();clearInterval(timer);pending.current?.abort();pending.current=null};
 },[open,userId,sessionId,peer]);
 function clear(){
  pending.current?.abort();pending.current=null;
  position.current=null;latest.current=undefined;announce(false);show([]);older(false);allow(false);lock(false);tell("");
 }
 async function run(send=false,before=null,background=false){
  if(!dialog.current?.open||document.hidden)return;
  if(pending.current){
   if(background||!pending.current.poll)return;
   pending.current.abort();
  }
  const ctrl=new AbortController();
  pending.current={ctrl,poll:background,abort:()=>ctrl.abort()};
  if(!background){lock(true);tell("")}
  async function request(payload){
   const res=await fetch("/api/reader-messages",{method:"POST",cache:"no-store",signal:ctrl.signal,
    headers:{"Content-Type":"application/json",...readerHeaders(userId,sessionId)},
    body:JSON.stringify({...payload,peer})}).catch(()=>{throw Error("temporary")});
   if(res.status>=500)throw Error("temporary");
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
   const newest=page.items.at(-1)?.id??null;
   if(background&&latest.current!==undefined){
    tell(old=>old===refreshWarning?"":old);
    announce(newest!==latest.current);
    return;
   }
   if(!before){
    latest.current=newest;announce(false);
    tell(old=>background&&old===sendWarning?old:"");
   }
   // Capture just before inserting, since the reader can scroll during the request.
   const anchor=before&&log.current?.firstElementChild;
   position.current=anchor?{anchor,top:anchor.getBoundingClientRect().top}:{};
   show(prev=>before?[...page.items,...prev]:page.items);
   older(page.more===true);allow(true);
  }catch(error){
   if(ctrl.signal.aborted)return;
   if(!send&&latest.current!==undefined&&error.message==="temporary"){
    tell(old=>old||(before?"Eski mesajlar yüklenemedi. Daha eski mesajlar düğmesiyle tekrar deneyin.":refreshWarning));
    return;
   }
   latest.current=undefined;show([]);older(false);allow(false);announce(false);
   tell(error.message==="403"?"Yazışmaya erişilemiyor. Arkadaşlık durumunu kontrol et.":
    sent?"Mesaj gönderildi. Listeyi yenile.":send?sendWarning:"Mesajlar yüklenemedi. Tekrar dene.");
  }finally{if(pending.current?.ctrl===ctrl){pending.current=null;lock(false)}}
 }
 return <>
  <button type="button" onClick={()=>{dialog.current.showModal();toggle(true)}}>Özel mesaj</button>
  <dialog ref={dialog} className={s.box} aria-label="Özel yazışma" onCancel={()=>{clear();toggle(false)}} onClose={e=>{
    if(e.target===e.currentTarget&&!e.currentTarget.open){clear();toggle(false)}
  }}>
   <header><strong>{name||"Arkadaşın"} · Özel mesajlar</strong>
    <button type="button" onClick={()=>{clear();toggle(false);dialog.current.close()}}>Kapat</button></header>
   <div className={s.tools}>
   <button type="button" disabled={busy} onClick={()=>run()}>{updates?"Yeni mesajlar · Yenile":"Yenile"}</button>
   {more&&items.length>0&&<button type="button" disabled={busy} onClick={()=>run(false,items[0].id)}>Daha eski mesajlar</button>}
   </div>
   <div className={s.history} ref={log} role="log" tabIndex={0} aria-label="Yazışma">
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
