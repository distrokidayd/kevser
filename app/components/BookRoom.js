"use client";
import {useState,useRef,useEffect,useLayoutEffect} from "react";
import {localEventTimes,eventLabel} from "../lib/eventTime.mjs";
import {useClerk} from "@clerk/nextjs";
import {validAnchor} from "../lib/readerLinks.mjs";
import {useParams} from "next/navigation";
import {roomScope} from "../lib/roomHistory.mjs";
import {returningWindow,eventPreview,roomBookmark,restoreRoomPost,eventContext,answerLabel,readingWindow,eventPosition,restoreEvent,roomDraftKey,updateRoomDraft} from "../lib/roomHistory.mjs";
import {roomPollExpired,roomPostOutcome,currentRoomProfile,watchRoomVisibility,visibleRoom,exampleRoom,roomPerson,roomSessionMatches,roomScoreWarning} from "../lib/roomPrivacy.mjs";
import {readerHeaders} from "../lib/readerReplies.mjs";
import {Controls} from "./ReaderPeople";
import s from "./bookRoom.module.css";
const missingEvent="Bu duyuru artık görüntülenemiyor.";

function RoomMember({feed,item,userId,sessionId,relations}){
 const [expanded,setExpanded]=useState(false);
 const person=roomPerson(feed,item,userId,expanded);
 const [status,setStatus]=useState("");
 const pending=useRef(null);
 useEffect(()=>{
   setStatus("");
   return ()=>{pending.current?.abort();pending.current=null};
 },[expanded,item.id,item.handle,item.member,userId]);
 async function visit(){
   if(pending.current)return;
   const ctrl=new AbortController();
   pending.current=ctrl;
   setStatus("checking");
   try{
     const href=await currentRoomProfile(feed,item,userId,fetch,ctrl.signal,sessionId);
     if(ctrl.signal.aborted)return;
     if(href)window.location.assign(href);
     else setStatus("unavailable");
   }catch{if(!ctrl.signal.aborted)setStatus("unavailable")}
   finally{if(pending.current===ctrl)pending.current=null}
 }
 if(!person)return <strong>***</strong>;
 return <details onToggle={e=>setExpanded(e.currentTarget.open)}>
   <summary>{person.name}</summary>
   {person.target&&<Controls target={person.target} name={person.name} kind="member" enabled={relations} userId={userId}/>}
   {person.href&&<button type="button" disabled={status==="checking"} onClick={visit}>{status==="checking"?"Kontrol ediliyor…":"Sayfasına git →"}</button>}
   {person.href&&status==="unavailable"&&<small role="status"> Suhuf sayfasına şu anda ulaşılamıyor.</small>}
 </details>;
}

function EventPreview({draft,instant}){
 const [preview,setPreview]=useState(null);
 const photo=draft.photo;
 useEffect(()=>{
   if(!photo)return;
   const src=URL.createObjectURL(photo);
   setPreview({photo,src});
   return ()=>URL.revokeObjectURL(src);
 },[photo]);
 const item=eventPreview(draft,instant);
 return <article aria-label="Duyuru önizlemesi">
   <small>Önizleme · Henüz paylaşılmadı</small>
   {photo&&preview?.photo===photo&&<img src={preview.src} alt="Seçilen etkinlik görseli" style={{width:"100%",maxHeight:250,objectFit:"contain",borderRadius:9,marginTop:10}}/>}
   <RoomContent m={item}/>
   {item.destination&&<small>Etkinlik bağlantısı · {item.destination}</small>}
 </article>;
}

function RoomContent({m,book}){
 return <>
     {m.has_image&&<img src={"/api/book-room?"+new URLSearchParams({book,image:m.id})} alt={m.title||"Etkinlik görseli"} loading="lazy" style={{width:"100%",borderRadius:9,marginTop:10}}/>}
     {m.title&&<h3>{m.title}</h3>}
     {m.starts_at&&<div>Etkinlik · <time style={{float:"none",fontSize:"inherit",color:"#efc477"}} dateTime={m.starts_at}>{eventLabel(m.starts_at)}</time></div>}
     {m.venue&&<b>{m.venue}</b>}
     <p dir="auto">{m.body}</p>
     {m.link&&<a href={m.link} target="_blank" rel="noopener noreferrer">Etkinlik bağlantısı ↗</a>}
 </>;
}

export default function BookRoom(props){
 return <RoomSession key={roomScope(props)} {...props}/>;
}

function RoomSession({hidden=false,sample=false,bookSlug:book,title,author,userId,sessionId,relations}){
 const {lang}=useParams();
 const [visible,setVisible]=useState(false);
 const examples=useRef([]);
 const attempts=useRef(new WeakMap()),sending=useRef(false);
 const panel=useRef(null),generation=useRef(0);
 const [open,toggle]=useState(false),[tab,change]=useState("chat"),[event,select]=useState(null);
 const [feed,setFeed]=useState(null),[error,warn]=useState(""),[tick,refresh]=useState(0);
 const [showScore,explainScore]=useState(false);
 const [writing,compose]=useState(false),[busy,lock]=useState(false);
 const [cursors,setCursors]=useState([]);
 const kind=event?"answer":tab;
 const [drafts,setDrafts]=useState(()=>new Map());
 const draftKey=roomDraftKey(userId,book,kind,event?.id);
 const draft=drafts.get(draftKey)||{};
 const instants=localEventTimes(draft.start);
 const instant=instants.length===1?instants[0]:instants.find(t=>t===draft.instant);
 const invalidLink=kind==="event"&&eventPreview(draft,instant).invalidLink;
 function edit(patch){setDrafts(old=>updateRoomDraft(old,draftKey,patch))}
 function field(name){
   return {name,disabled:busy,value:draft[name]||"",onChange:e=>edit({[name]:e.target.value})};
 }
 function choosePhoto(e){
   const photo=e.target.files?.[0];
   e.target.value="";
   if(!photo)return;
   if(!photo.size||photo.size>3*1024*1024||!["image/jpeg","image/png","image/webp"].includes(photo.type)){
     warn("En fazla 3 MiB boyutunda bir JPEG, PNG veya WebP seçin.");return;
   }
   warn("");edit({photo});
 }
 useLayoutEffect(()=>{
   if(hidden&&panel.current?.open)panel.current.close();
 },[hidden]);
 const bookmark=useRef(null),origin=useRef(null),returning=useRef(null);
 const {openSignIn}=useClerk();
 const resumeEvent=useRef(null);
 function login(){
   const back=new URL(window.location.href);
   back.hash="kitap-sohbeti-"+tab+(validAnchor(event?.id)?"-"+event.id:"");
   panel.current.close();
   openSignIn({forceRedirectUrl:back.href,signUpForceRedirectUrl:back.href});
 }
 useEffect(()=>{
   if(!userId||hidden)return;
   function resumeRoom(){
     const match=location.hash.match(/^#kitap-sohbeti-(chat|event)(?:-(.+))?$/);
     if(!match||match[2]&&(match[1]!=="event"||!validAnchor(match[2])))return;
     history.replaceState(history.state,"",location.pathname+location.search);
     resumeEvent.current=match[2]||null;
     change(match[1]);toggle(true);
     if(!panel.current.open)panel.current.showModal();
   }
   resumeRoom();
   window.addEventListener("hashchange",resumeRoom);
   return ()=>window.removeEventListener("hashchange",resumeRoom);
 },[userId,hidden]);
 const query=new URLSearchParams({book,kind,before:cursors.at(-1)||"",event:event?.id||""}).toString();
 useEffect(()=>{
   if(!open)return;
   return watchRoomVisibility(document,window,shown=>{
     if(!shown){
       bookmark.current??=roomBookmark(panel.current,query);
       generation.current++;
       setFeed(null);
       refresh(n=>n+1);
     }
     setVisible(shown);
   });
 },[open,query]);
 useEffect(()=>{
   if(!open||!visible)return;
   if(sample){
     setFeed({...exampleRoom(kind,userId,examples.current),query});
     return;
   }
   const ctrl=new AbortController();
   const stale=roomPollExpired(generation,ctrl.signal);
   const resume=bookmark.current?.query===query?bookmark.current:null;
   let pending=false,first=resume?.first,held=null;
   async function page(before,anchor){
     const params=new URLSearchParams(query);
     if(anchor)params.set("anchor",anchor);
     if(before)params.set("before",before);
     const res=await fetch("/api/book-room?"+params,{signal:ctrl.signal,cache:"no-store",headers:readerHeaders(userId,sessionId)})
       .catch(()=>{throw Error("temporary")});
     if(res.status>=500)throw Error("temporary");
     if(res.status===409)throw Error("session");
     if(kind==="answer"&&[403,404,410].includes(res.status))throw Error("eventUnavailable");
     if(!res.ok)throw Error();
     const data=await res.json();
     if(!roomSessionMatches(data,userId))throw Error("session");
     return data;
   }
   async function load(){
     if(pending||stale())return;
     pending=true;
     try{
       const target=kind==="event"&&resumeEvent.current;
       let data=await page(held,target||undefined);
       if(stale())return;
       if(target){
         resumeEvent.current=null;
         const item=data.items.find(m=>m.id===target);
         if(item){
           change("event");select(eventContext(item));setFeed(null);return;
         }
         warn("Duyuru bulunamadı. Güncel duyurular gösteriliyor.");
         data=await page();
         if(stale())return;
       }
       if(!held&&!cursors.length){
         // Even at the top a reader may be using a member menu or its private dialog.
         const reading=panel.current?.querySelector("article[data-post] details[open]");
         const windowPage=kind==="event"&&returning.current?returningWindow(returning.current,data):
           readingWindow(first,data,bookmark.current?.top??(reading?1:panel.current?.scrollTop));
         if(windowPage){
           data=await page(windowPage.before,windowPage.anchor);
           if(stale())return;
           held=windowPage.before||data.held||null;
           bookmark.current??=roomBookmark(panel.current,query);
         }
       }
       first=data.items[0]?.id;
       setFeed({...data,query,held});
       warn(old=>old===missingEvent||old==="Sohbet yüklenemedi."||old==="Oturum değişti. Sayfayı yenileyin."?"":old);
      }catch(err){
       if(stale())return;
       if(err.message==="eventUnavailable"){
         setFeed(null);warn(missingEvent);
       }else if(err.message==="session"){
         setFeed(null);warn("Oturum değişti. Sayfayı yenileyin.");
       }else{
         if(err.message!=="temporary")setFeed(null);
         warn("Sohbet yüklenemedi.");
       }
     }
     finally{pending=false}
   }
   load();
   const timer=setInterval(load,15000);
   return ()=>{clearInterval(timer);ctrl.abort()};
 },[sample,open,visible,query,tick,userId,sessionId,kind,cursors.length]);
 function go(next,item=null,button=null){
   resumeEvent.current=null;
   if(!item&&!event&&next===tab)return;
   if(item)origin.current=eventPosition(panel.current,button,current?.held?[...cursors,current.held]:cursors,current?.items[0]?.id);
   const back=event&&next==="event"&&!item?origin.current:null;
   returning.current=back;
   if(!item)origin.current=null;
   panel.current.scrollTop=0;
   setCursors(back?.cursors||[]);change(next);select(item?eventContext(item):null);
   explainScore(false);compose(false);warn("");setFeed(null)
 }
 async function send(e){
   e.preventDefault();
   if(!current?.signed||busy||sending.current||scoreWarning)return;
   if(invalidLink){warn("Geçerli bir HTTPS bağlantısı girin.");return}
   if(sample){
     if(!userId||kind==="event")return;
     const body=draft.body?.trim();
     if(!body){warn("Bir mesaj yazın.");return}
     examples.current.unshift({id:"local-"+examples.current.length,kind,body,created_at:new Date().toISOString()});
     edit(null);warn("");refresh(n=>n+1);panel.current.scrollTop=0;
     return;
   }
   const form=e.currentTarget,data=new FormData(form);
   sending.current=true;lock(true);warn("");
   try{
     if(kind==="event"&&data.get("start")){
       if(!instant){warn("Etkinlik saatini kontrol edin.");return}
       data.set("start",instant);
     }
     if(!attempts.current.has(draft))attempts.current.set(draft,crypto.randomUUID());
     data.set("request",attempts.current.get(draft));
     data.set("member",userId);data.set("book",book);data.set("kind",kind);
     if(event)data.set("event",event.id);
     if(kind==="event"&&draft.photo)data.set("photo",draft.photo);
     const res=await fetch("/api/book-room",{method:"POST",headers:readerHeaders(userId,sessionId),body:data});
     const result=await res.json();
     const outcome=roomPostOutcome(generation,res.ok,result);
     if(outcome!=="sent"){
       if(outcome==="session"){setFeed(null);warn("Oturum değişti. Sayfayı yenileyin.");return}
       if(outcome==="score"){
         setFeed(old=>old?{...old,score:null}:old);
         refresh(n=>n+1);
         warn("Etkinlik gönderilmedi. Taslağınız korundu.");
       }else warn(result?.error||"Gönderilemedi.");
       return;
     }
     if(panel.current)panel.current.scrollTop=0;
     edit(null);setCursors([]);compose(false);refresh(n=>n+1);
   }catch{warn("Gönderim doğrulanamadı. Taslağınız burada duruyor. Tekrar göndermeden önce listeyi kontrol edin.")}
   finally{sending.current=false;lock(false)}
 }
 const current=visibleRoom(feed,query,userId,open&&visible);
 const scoreWarning=roomScoreWarning(kind,current?.score,drafts.has(draftKey));
 useLayoutEffect(()=>{
   if(!open||!current)return;
   const saved=bookmark.current;
   bookmark.current=null;
   const back=kind==="event"&&returning.current;
   const position=back||(saved?.query===query?saved:null);
   if(!position)return;
   returning.current=null;
   const restore=back?restoreEvent:restoreRoomPost;
   const box=panel.current,target=restore(box,position);
   if(!target)return;
   if(back)target.focus({preventScroll:true});
   // Late event images can move the reply button. Stop following on user input.
   const observer=new ResizeObserver(()=>restore(box,position));
   box.querySelectorAll("article").forEach(article=>observer.observe(article));
   const events=["wheel","touchstart","keydown","pointerdown"];
   const timer=setTimeout(stop,5000);
   function stop(){
     clearTimeout(timer);observer.disconnect();
     events.forEach(name=>box.removeEventListener(name,stop));
   }
   events.forEach(name=>box.addEventListener(name,stop));
   return stop;
 },[open,current,kind,query]);
 return <>
  {!hidden&&<button type="button" className={s.bubble} onClick={()=>{toggle(true);panel.current.showModal()}} aria-label={title+" sohbetini aç"+(drafts.size?" · "+drafts.size+" taslak":"")}>
   <svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M4 17 2 22l6-2a10 9 0 1 0-4-3Z"/><path d="M7 11h2m2 0h2m2 0h2"/></svg>
   <span>{author}<br/>{title}</span>
   {drafts.size>0&&<small style={{color:"#0b3040",background:"#ffdc93",padding:"3px 6px",borderRadius:8}}>{drafts.size} taslak</small>}
  </button>}
  <dialog ref={panel} className={s.panel} aria-label={title+" kitap grubu"} onClose={e=>{if(e.target!==e.currentTarget||e.currentTarget.open)return;bookmark.current=null;generation.current++;toggle(false);setFeed(null);setVisible(false)}}>
   <header><div>{author} / {title}</div>
    {current?.held&&<button className={s.gold} type="button" disabled={busy} onClick={()=>{panel.current.scrollTop=0;refresh(n=>n+1)}}>↑ {kind==="event"?"Yeni duyurular":"Yeni mesajlar"}</button>}
    <button aria-label="Kapat" onClick={()=>panel.current.close()}>×</button></header>
   <nav>{["chat","event"].map(t=>{
     const chatDraft=Number(drafts.has(roomDraftKey(userId,book,"chat")));
     const count=t==="chat"?chatDraft:drafts.size-chatDraft;
     return <button disabled={busy} key={t} onClick={()=>go(t)} aria-pressed={t===tab}>{t==="chat"?"Kitap Grubu":"Etkinlik / Duyuru"}{count>0&&<small> · {count} taslak</small>}</button>
   })}</nav>
   {sample&&<p>Örnek sohbet · Mesajlar yalnızca size görünür ve sayfa yenilenince silinir.{userId?" Örnek profil puanı 0.":""}</p>}
   {event&&<>
     <button disabled={busy} onClick={()=>go("event")}>← Duyurulara dön</button>
     {current&&!current.offline&&<details key={event.id}>
       <summary style={{cursor:"pointer",paddingBlock:10,color:"#ffdc93"}}>Duyuruyu göster · {event.title}</summary>
       <article><RoomContent m={event} book={book}/></article>
     </details>}
   </>}
   {event&&!current&&error===missingEvent&&draft.body&&
     <label>Yanıt taslağınızı sayfadan ayrılmadan önce kopyalayabilirsiniz.
       <textarea readOnly aria-label="Yanıt taslağı" value={draft.body}/>
     </label>}
   {error&&<p role="alert">{current&&error==="Sohbet yüklenemedi."?"Sohbet yenilenemedi. Son yüklenen iletiler gösteriliyor.":error} {(!current||error==="Sohbet yüklenemedi.")&&<button type="button" onClick={()=>refresh(n=>n+1)}>Yeniden dene</button>}</p>}
   {current?.signed&&kind==="event"&&(writing||showScore)&&<div aria-live="polite">
     {scoreWarning?<p role="alert">{scoreWarning} {!sample&&<button type="button" onClick={()=>refresh(n=>n+1)}>Puanı yenile</button>}</p>:
       <p>Profil puanınız {current.score} · Etkinlik oluşturabilirsiniz.</p>}
   </div>}
   {!current?!error&&<p>Yükleniyor…</p>:<>
    {current.offline?<p>Önizleme · {tab==="chat"?"Bu kitap için sohbet henüz açılmadı.":"Etkinlik oluşturmak için 400 profil puanı gerekir. Tüm üyeler etkinliklere yanıt verebilir."}</p>:
     !current.signed&&userId?<div role="status">
       <p>Oturumun açık. Sohbete katılmak için Kevser profilini tamamla. Ardından bu pencereye dönüp tekrar kontrol et.</p>
       <a href={"/"+encodeURIComponent(lang||"tr")+"/profile"} target="_blank" rel="noopener noreferrer" style={{color:"#ffdc93"}}>Profilimi aç ↗</a>{" "}
       <button type="button" onClick={()=>refresh(n=>n+1)}>Profili tekrar kontrol et</button>
     </div>:
     !current.signed?<button onClick={login}>Sohbete katılmak için giriş yap</button>:
     kind==="event"&&!writing?<button className={s.gold} onClick={()=>{warn("");explainScore(true);if(!scoreWarning||drafts.has(draftKey))compose(true)}}>{drafts.has(draftKey)?"Etkinlik taslağına dön":"＋ Etkinlik oluştur"}</button>:
     <form onSubmit={send} key={query}>
       {kind==="event"&&<>
        <input {...field("title")} aria-label="Başlık" placeholder="Etkinlik başlığı" required/>
        <label>Etkinlik zamanı · Yerel saat ({Intl.DateTimeFormat().resolvedOptions().timeZone})
          <input {...field("start")} type="datetime-local" onChange={e=>edit({start:e.target.value,instant:""})}/>
        </label>
        {draft.start&&!instants.length&&<p role="alert">Bu tarih veya saat bulunduğunuz saat diliminde geçerli değil. Başka bir saat seçin.</p>}
        {instants.length>1&&<label>Saat değişimi nedeniyle bu saat iki kez yaşanıyor.
          <select {...field("instant")} required>
            <option value="">Saat farkını seçin</option>
            {instants.map(t=><option key={t} value={t}>{eventLabel(t)}</option>)}
          </select>
        </label>}
        {instant&&<small>{eventLabel(instant)} · Okurlar kendi yerel saatlerinde görecek.</small>}
        <input {...field("venue")} aria-label="Yer" placeholder="Buluşma yeri"/>
        <label>Etkinlik görseli · En fazla 3 MiB<input disabled={busy} onChange={choosePhoto} type="file" accept="image/jpeg,image/png,image/webp"/></label>
        {draft.photo&&<div style={{overflowWrap:"anywhere"}}>{draft.photo.name} <button type="button" disabled={busy} onClick={()=>edit({photo:null})}>Görseli kaldır</button></div>}
        <input {...field("link")} aria-label="Bağlantı" type="url" placeholder="https://…"/>
       </>}
       <textarea {...field("body")} required placeholder={kind==="chat"?"Kitap grubuna yaz…":kind==="event"?"Duyurunu yaz…":"Yanıtını yaz…"} aria-label="Mesaj"/>
       {invalidLink&&<small role="alert">Bağlantı https:// ile başlamalı ve kullanıcı bilgisi içermemeli.</small>}
       {kind==="event"&&<details><summary style={{cursor:"pointer",color:"#ffdc93"}}>Duyuruyu önizle</summary>
         <EventPreview draft={draft} instant={instant}/>
       </details>}
       <button className={s.gold} disabled={busy||!!scoreWarning||!!draft.start&&!instant||invalidLink}>{sample?"Örneğe ekle":"Gönder"}</button>
       {writing&&<button type="button" disabled={busy} onClick={()=>compose(false)}>Kapat</button>}
       {drafts.has(draftKey)&&<><button type="button" disabled={busy} onClick={()=>{
         if(window.confirm("Bu taslak silinsin mi?")){edit(null);warn("");compose(false)}
       }}>Taslağı sil</button>
       <small style={{display:"block"}}>Taslak bu kitap sayfasında sekme değiştirirken korunur. Sayfayı yenilerseniz silinir.</small></>}
     </form>}
    {!current.offline&&!current.items.length&&<p>{cursors.length?"Bu sayfada başka kayıt yok.":event?"Bu duyuruya henüz yanıt verilmedi.":"Henüz gönderi yok."}</p>}
    {current.items.map(m=><article key={m.id} data-post={m.id}>
     <time>{new Date(m.created_at).toLocaleString("tr-TR")}</time>
     {sample?<strong>{m.name}</strong>:<RoomMember feed={current} item={m} userId={userId} sessionId={sessionId} relations={relations}/>}
     <RoomContent m={m} book={book}/>
     {kind==="event"&&<button disabled={busy} data-event={m.id} onClick={e=>go("event",m,e.currentTarget)}>{answerLabel(drafts,current.signed?userId:null,book,m)}</button>}
    </article>)}
    {(current.more||cursors.length>0)&&<nav aria-label="Sohbet geçmişi">
      <button disabled={busy||!cursors.length} onClick={()=>{setCursors(prev=>prev.slice(0,-1));panel.current.scrollTop=0}}>← Daha yeni</button>
      <button disabled={busy||!current.more} onClick={()=>{setCursors(prev=>[...prev,...(current.held?[current.held]:[]),current.items.at(-1).id]);panel.current.scrollTop=0}}>Daha eski →</button>
    </nav>}
   </>}
  </dialog>
 </>;
}
