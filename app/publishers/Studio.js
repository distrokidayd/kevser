"use client";
import {useRouter} from "next/navigation";
import {useEffect,useRef,useState,useTransition} from "react";
import {planTickDelay,watchPlan,studioPlanId,studioSession,readPlan,savePlan,deadline,extensionOffer} from "../lib/studioPlan.mjs";
import catalog from "../lib/klasikler.json";
import ReportReview from "../components/ReportReview";
import {useAuth} from "@clerk/nextjs";
import EpubDesk from "./EpubDesk";
import s from "./studio.module.css";

const menus=[["desk","Çalışma masası"],["pool","Havuz"],["earn","Gelirler"],["profile","Profil ve dosyalar"]];
function dateText(ms){return new Date(ms).toLocaleString("tr-TR",{dateStyle:"medium",timeStyle:"short"})}
export default function Studio(props){
 const auth=useAuth();
 const session=studioSession(props,auth);
 if(!auth.isLoaded)return <p role="status">Stüdyo oturumu doğrulanıyor…</p>;
 if(!session)return <section className={s.panel}><p role="alert">Oturum değişti. Stüdyoyu güncel hesabınla yeniden aç.</p>
 <button className={s.primary} onClick={()=>window.location.reload()}>Oturumu yenile</button></section>;
 return <Workspace key={session.planId} {...session} demo={props.demo} lang={props.lang} shelf={props.shelf}/>;
}
function Workspace({planId,lang="tr",member,ownerLink=null,demo=false,shelf}){
 const books=demo?catalog:shelf;
 const router=useRouter();
 const [refreshing,transition]=useTransition();
 const [tab,tabTo]=useState("desk"),[query,setQuery]=useState(""),[request,setRequest]=useState(null),[job,setJob]=useState(null),[stored,setStored]=useState(false),[notice,say]=useState("");
 const desk=useRef(null),dirty=useRef(false);
 const [now,tick]=useState(Date.now);
 const storage=()=>demo&&!member?sessionStorage:localStorage;
 useEffect(()=>{
   if(!planId)return;
   function restore(changed=false){
     tick(Date.now());
     try{
       setJob(readPlan(storage(),planId,books,true));setStored(true);
       if(changed)say("Çalışma planı yenilendi.");
     }
     catch{setJob(null);setStored(false);say("Çalışma planı okunamadı. Kayıt korunuyor.")}
   }
   restore();
   return watchPlan(window,document,planId,storage,restore);
 },[planId,books]);
 useEffect(()=>{
   const delay=planTickDelay(job,now);
   if(delay===null)return;
   const timer=setTimeout(()=>tick(Date.now()),Math.max(1,now+delay-Date.now()));
   return ()=>clearTimeout(timer);
 },[job,now]);
 function remember(next,message){
   try{
     savePlan(storage(),planId,job,next,books,!!job&&!current);
     setJob(next);tick(Date.now());say(message);
   }catch{say("Plan kaydedilemedi. Başka bir sekmede değişmiş olabilir. Düzenlemelerini kaydedip sayfayı yenile.")}
 }
 const offer=extensionOffer(job,now);
 function finishPlan(){
   if(!stored||!job)return;
   const label=current?current.title+" ("+job.id+")":"Baskı "+job.id;
   if(confirm(label+" için çalışma planı tamamlansın mı? Süre takibi sona erecek. EPUB taslaklarınız korunacak."))
     remember(null,"Plan tamamlandı. EPUB taslakları korundu.");
 }
 function extendPlan(){
   const fresh=extensionOffer(job,Date.now());
   if(!fresh){
     tick(Date.now());
     say("Ek süre de doldu. Planınız ve taslaklarınız korundu.");
     return;
   }
   remember(fresh.next,"Yeni bitiş tarihi "+dateText(fresh.end)+".");
 }
 function choose(item){setRequest({...item,member});tabTo("desk");requestAnimationFrame(()=>desk.current?.scrollIntoView({behavior:"smooth",block:"start"}))}
 const normalize=t=>t.toLocaleLowerCase("tr").normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ı","i");
 const filtered=books.filter(b=>normalize(b.title+" "+b.author+" "+b.original+" "+(b.editionId||b.language)).includes(normalize(query)));
 const current=books.find(b=>studioPlanId(b)===job?.id),featured=current||books[0],period=job&&deadline(job,now);
 function start(b){
 if(current&&studioPlanId(b)===job.id)return;
 if(job&&!confirm("Mevcut plan ("+job.id+") yerine "+b.title+" ("+studioPlanId(b)+") için yeni bir plan başlatılsın mı? Eski planın süresi sıfırlanacak. EPUB taslakları korunacak."))return;
 remember({id:studioPlanId(b),start:Date.now(),extended:false},"15 günlük çalışma planı başladı.")}
 return <main className={s.shell}><aside className={s.rail}><div className={s.brand}><b>K</b><span>Kevser<small>YAYIN EVİ</small></span></div><nav aria-label="Stüdyo">{menus.map(([id,name])=><button key={id} aria-current={tab===id?"page":undefined} onClick={()=>tabTo(id)}>{name}</button>)}</nav><a href={`/${lang}/profile?sekme=kitaplik`}>Kitaplığa dön ↗</a></aside>
 <div className={s.content}><header className={s.head}><div><p className={s.kicker}>Kevser Yayın Evi</p><h1>Yayıncı stüdyosu</h1></div>{ownerLink&&<a className={s.secondary} href={ownerLink} target="_blank" rel="noreferrer">Kitabımı düzenle ↗</a>}</header>
 {notice&&<p className={s.notice} role="status">{notice}</p>}
 <div hidden={tab!=="desk"}>
 {demo&&!member&&planId&&<p>Misafir çalışma planı yalnızca bu sekmede tutulur.</p>}
 {job&&!current&&<section className={s.notice} role="status">
   <h2>Planınızdaki baskı şu anda rafta yok</h2>
   <p>Baskı kodu {job.id} · {period.days} günlük plan · {dateText(period.end)}</p>
   <p>Planınız ve EPUB taslaklarınız korunuyor. Baskı yeniden erişilebilir olduğunda çalışmanıza devam edebilirsiniz.</p>
   <button type="button" className={s.secondary} disabled={!stored} onClick={finishPlan}>Planı tamamla</button>
 </section>}
 {!demo&&(!books.length||(job&&!current))&&<button type="button" className={s.secondary} disabled={refreshing}
   onClick={()=>transition(()=>router.refresh())}>{refreshing?"Raf yenileniyor…":"Rafı yenile"}</button>}
 {featured?<section className={s.feature}><div><p className={s.kicker}>{current?"Bu cihazdaki çalışmam":"Geleneksel eserler"}</p><h2>{featured.title}</h2><p>{featured.author} · {featured.editionId||featured.language.toUpperCase()}</p>
 {current&&!job.extended&&!offer&&<p>Beş günlük ek süre de doldu. EPUB taslaklarınız korunuyor.</p>}
 {current&&<p>{period.days} günlük plan · {dateText(period.end)} · {period.remaining?period.remaining+" gün kaldı":"Süre doldu"}</p>}
 <div className={s.buttons}><button className={s.gold} onClick={()=>choose({record:featured})}>Çalışma masasında aç →</button>{current&&offer&&<button onClick={extendPlan}>5 gün uzat · Yeni bitiş {dateText(offer.end)}</button>}{current&&<button onClick={finishPlan}>Planı tamamla</button>}</div></div><img src={"/eserler/"+featured.cover} alt={(featured.title)+" kitap kapağı"}/></section>:<p role="status">Katalogda açılabilir EPUB bulunamadı. Kendi dosyanızı veya kayıtlı taslağınızı açabilirsiniz.</p>}
 <section className={s.panel}><div className={s.row}><h2>Eser seçimi</h2><input type="search" aria-label="Eser veya yazar ara" value={query} placeholder="Eser veya yazar ara" onChange={e=>setQuery(e.target.value)}/></div>
 <div className={s.shelf}>{filtered.map(b=><div key={studioPlanId(b)} className={s.book}><img src={"/eserler/"+b.cover} alt="" loading="lazy"/><div><strong>{b.title}</strong><small>{b.author} · {b.editionId||b.language.toUpperCase()}</small><div className={s.links}><button onClick={()=>choose({record:b})}>Aç</button><button disabled={!stored||current===b} onClick={()=>start(b)}>{current===b?"Planda":"Plana al"}</button></div></div></div>)}</div>{!filtered.length&&<p>Eşleşen eser bulunamadı.</p>}</section>
 <div ref={desk}><EpubDesk key={member||"guest"} member={member} request={request?.member===member?request:null} dirtyRef={dirty} choose={choose}/></div></div>
 {tab==="pool"&&(demo?<section className={s.panel}><h2>Şikâyet havuzu</h2><a href="/tr/inceleme-denemesi">Örnek şikâyeti incele →</a></section>:<ReportReview expanded publisherView/>)}
 {tab==="earn"&&<section className={s.panel}><h2>Gelirler</h2><p>Hakediş hesabı henüz bağlı değil. Yorumlu baskılardan ayrılacak katkı paylarının burada izlenmesi planlanıyor.</p></section>}
 {tab==="profile"&&<section className={s.panel}><h2>Profil ve kalıcı dosyalar</h2><p>Başvuru durumunu profilinden takip edebilirsin.</p><a href={`/${lang}/profile?sekme=yayinci`}>Yayıncı profilini aç →</a></section>}
 </div></main>
}
