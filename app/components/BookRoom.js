"use client";
import {useState,useRef,useEffect} from "react";
import {SignInButton} from "@clerk/nextjs";
import {Controls} from "./ReaderPeople";
import s from "./bookRoom.module.css";

export default function BookRoom({bookSlug:book,title,author,userId,relations}){
 const panel=useRef(null);
 const [open,toggle]=useState(false),[tab,change]=useState("chat"),[event,select]=useState(null);
 const [feed,setFeed]=useState(null),[error,warn]=useState(""),[tick,refresh]=useState(0);
 const [writing,compose]=useState(false),[busy,lock]=useState(false);
 const kind=event?"answer":tab;
 const query=new URLSearchParams({book,kind,event:event?.id||""}).toString();
 useEffect(()=>{
   if(!open)return;
   const ctrl=new AbortController();
   let pending=false;
   async function load(){
     if(pending)return;
     pending=true;
     try{
       const res=await fetch("/api/book-room?"+query,{signal:ctrl.signal,cache:"no-store"});
       if(!res.ok)throw Error();
       const data=await res.json();
       if(!ctrl.signal.aborted)setFeed({...data,query});
     }catch{if(!ctrl.signal.aborted)warn("Sohbet yüklenemedi.")}
     finally{pending=false}
   }
   load();
   const timer=setInterval(()=>{if(!document.hidden)load()},15000);
   return ()=>{clearInterval(timer);ctrl.abort()};
 },[open,query,tick]);
 function go(next,item=null){change(next);select(item);compose(false);warn("");setFeed(null)}
 async function send(e){
   e.preventDefault();
   if(busy)return;
   const form=e.currentTarget,data=Object.fromEntries(new FormData(form));
   lock(true);warn("");
   try{
     if(data.start)data.start=new Date(data.start).toISOString();
     const res=await fetch("/api/book-room",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...data,kind,book,event:event?.id})});
     const result=await res.json();
     if(!result.ok){warn(result.error||"Gönderilemedi.");return}
     form.reset();compose(false);refresh(n=>n+1);
   }catch{warn("Gönderim doğrulanamadı.")}
   finally{lock(false)}
 }
 const current=feed?.query===query?feed:null;
 return <>
  <button type="button" className={s.bubble} onClick={()=>{toggle(true);panel.current.showModal()}} aria-label={title+" sohbetini aç"}>
   <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M4 17 2 22l6-2a10 9 0 1 0-4-3Z"/><path d="M7 11h2m2 0h2m2 0h2"/></svg>
   <span>{author}<br/>{title}</span>
  </button>
  <dialog ref={panel} className={s.panel} aria-label={title+" kitap grubu"} onClose={()=>toggle(false)}>
   <header><div>{author} / {title}</div><button aria-label="Kapat" onClick={()=>panel.current.close()}>×</button></header>
   <nav>{["chat","event"].map(t=><button disabled={busy} key={t} onClick={()=>go(t)} aria-pressed={t===tab}>{t==="chat"?"Kitap Grubu":"Etkinlik / Duyuru"}</button>)}</nav>
   {event&&<button disabled={busy} onClick={()=>go("event")}>← {event.title} · Yanıtlar</button>}
   {error&&<p role="alert">{error}</p>}
   {!current?!error&&<p>Yükleniyor…</p>:<>
    {current.offline?<p>Önizleme · {tab==="chat"?"Bu kitap için sohbet henüz açılmadı.":"Etkinlik oluşturmak için 400 profil puanı gerekir. Tüm üyeler etkinliklere yanıt verebilir."}</p>:
     !current.signed?<SignInButton mode="modal"><button>Sohbete katılmak için giriş yap</button></SignInButton>:
     kind==="event"&&!writing?<button className={s.gold} onClick={()=>current.score<400?warn("Etkinlik oluşturmak için en az 400 profil puanı gerekiyor. Puanınız "+current.score+". Eksik puan "+(400-current.score)+"."):compose(true)}>＋ Etkinlik oluştur</button>:
     <form onSubmit={send} key={query}>
       {kind==="event"&&<>
        <input name="title" aria-label="Başlık" placeholder="Etkinlik başlığı" required/>
        <input name="start" aria-label="Tarih ve saat" type="datetime-local"/>
        <input name="venue" aria-label="Yer" placeholder="Buluşma yeri"/>
        <input name="link" aria-label="Bağlantı" type="url" placeholder="https://…"/>
       </>}
       <textarea name="body" required placeholder={kind==="chat"?"Kitap grubuna yaz…":kind==="event"?"Duyurunu yaz…":"Yanıtını yaz…"} aria-label="Mesaj"/>
       <button className={s.gold} disabled={busy}>Gönder</button>
       {writing&&<button type="button" disabled={busy} onClick={()=>compose(false)}>Vazgeç</button>}
     </form>}
    {!current.offline&&!current.items.length&&<p>Henüz gönderi yok.</p>}
    {current.items.map(m=><article key={m.id}>
     <time>{new Date(m.created_at).toLocaleString("tr-TR")}</time>
     {current.signed?<details><summary>{m.name}</summary>
      <Controls target={m.member} name={m.name} kind="member" enabled={relations} userId={userId}/>
     </details>:<strong>***</strong>}
     {m.title&&<h3>{m.title}</h3>}
     {m.starts_at&&<div>{new Date(m.starts_at).toLocaleString("tr-TR")}</div>}
     {m.venue&&<b>{m.venue}</b>}
     <p dir="auto">{m.body}</p>
     {m.link&&<a href={m.link} target="_blank" rel="noopener noreferrer">Etkinlik bağlantısı ↗</a>}
     {kind==="event"&&<button disabled={busy} onClick={()=>go("event",m)}>{m.replies} yanıt →</button>}
    </article>)}
   </>}
  </dialog>
 </>;
}
