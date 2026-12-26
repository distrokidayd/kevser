"use client";
import {useEffect,useState} from "react";
import {useAuth} from "@clerk/nextjs";
import styles from "./memberInbox.module.css";
import {useLanguage} from "../context/LanguageContext";
import {useParams} from "next/navigation";
import {workPaths} from "../lib/classicLabels";
import {publicationLink} from "../lib/publication.mjs";

export default function MemberInbox({onPublisher}){
  const {isLoaded,userId,sessionId}=useAuth();
  if(!isLoaded||!userId||!sessionId)return null;
  return <SessionInbox key={JSON.stringify([userId,sessionId])} userId={userId} sessionId={sessionId} onPublisher={onPublisher}/>;
}

function SessionInbox({userId,sessionId,onPublisher}){
  const {trial}=useLanguage();
  const {lang="tr"}=useParams();
  const [items,setItems]=useState([]);
  const [unread,setUnread]=useState(false);
  const [pending,setPending]=useState("");
  const [message,setMessage]=useState("");
  const [revision,reload]=useState(0);
  const [status,setStatus]=useState("loading");
  useEffect(()=>{
    const controller=new AbortController();
    setItems([]);setStatus("loading");setMessage("");
    fetch("/api/notifications",{headers:{"x-kevser-member":userId,"x-kevser-session":sessionId},signal:controller.signal,cache:"no-store"}).then(async res=>{
      const body=await res.json();
      if(!res.ok||!Array.isArray(body.notifications))throw Error();
      if(!controller.signal.aborted){setItems(body.notifications);setStatus("ready")}
    }).catch(()=>{if(!controller.signal.aborted)setStatus("error")});
    return ()=>controller.abort();
  },[revision,userId,sessionId]);
  async function mark(id){
    if(pending)return;
    if(trial){
      setItems(rows=>rows.map(row=>row.id===id?{...row,is_read:true}:row));
      setMessage("Bu görünümde okundu. Listeyi yenilediğinizde kayıtlı durum geri gelir.");
      return;
    }
    setPending(id);setMessage("");
    try{
      const response=await fetch("/api/notifications",{method:"PATCH",headers:{"x-kevser-member":userId,"x-kevser-session":sessionId,"Content-Type":"application/json"},body:JSON.stringify({id})});
      const data=await response.json();
      if(!response.ok||data.id!==id)throw Error();
      setItems(rows=>rows.map(row=>row.id===id?{...row,is_read:true}:row));
      setMessage("Mesaj okundu olarak işaretlendi.");
    }catch{setMessage("Okundu bilgisi kaydedilemedi. Listeyi yenileyip tekrar deneyin.")}
    finally{setPending("")}
  }
  const remaining=items.filter(n=>!n.is_read);
  const visible=unread?remaining:items;
  return <section className={styles.panel}>
    <h2>Sistem mesajları</h2>
    {trial&&<p>Önizlemede okundu işareti geçicidir. <a href="/tr/inceleme-denemesi">Örnek itiraz mesajlarını gör →</a></p>}
    <div className={styles.actions}>
      <button aria-pressed={!unread} onClick={()=>setUnread(false)}>Tümü ({items.length})</button>
      <button aria-pressed={unread} onClick={()=>setUnread(true)}>Okunmamış ({remaining.length})</button>
      <button disabled={!!pending||status==="loading"} onClick={()=>reload(n=>n+1)}>Yenile</button>
    </div>
    <p role="status">{status==="loading"?"Mesajlar yükleniyor…":status==="error"?"Mesajlar yüklenemedi. Yeniden denemek için Yenile’ye basın.":message}</p>
    {status==="ready"&&!visible.length&&<p>{unread?"Okunmamış mesajınız yok.":"Henüz sistem mesajınız yok."}</p>}
    {status==="ready"&&visible.map(n=><article key={n.id}>
      <small>{n.is_read?"Okundu":"Yeni"} · {new Date(n.created_at).toLocaleString("tr-TR")}</small>
      <h3>{n.title}</h3>
      <p dir="auto">{n.message}</p>
      <div className={styles.actions}>
        {!n.is_read&&<button disabled={!!pending} onClick={()=>mark(n.id)}>{pending===n.id?"Kaydediliyor…":"Okundu işaretle"}</button>}
        {n.type==="publisher"&&<button onClick={onPublisher}>Yayıncı / Stüdyo →</button>}
        {publicationLink(n.type,workPaths,lang)&&<a href={publicationLink(n.type,workPaths,lang)}>Bu baskıdaki katkılarımı gör →</a>}
      </div>
    </article>)}
  </section>;
}
