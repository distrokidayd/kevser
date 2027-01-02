"use client";
import {samplePages} from "../lib/studioSample.mjs";
import {useRouter} from "next/navigation";
import {useEffect,useRef,useState,useTransition} from "react";
import {comparisonSource,rememberComparison,planTimeLeft,planTickDelay,watchPlan,studioPlanId,studioSession,readPlan,savePlan,deadline,extensionOffer} from "../lib/studioPlan.mjs";
import {comparisonPage,studioTranslations,compareTranslations} from "../lib/translationGroups.mjs";
import catalog from "../lib/klasikler.json";
import ReportReview from "../components/ReportReview";
import {useAuth} from "@clerk/nextjs";
import EpubDesk from "./EpubDesk";
import s from "./studio.module.css";

const menus=[["desk","Çalışma masası"],["sample","Baskı inceleme"],["translations","Çeviri önerileri"],["pool","Havuz"],["earn","Gelirler"],["profile","Profil ve dosyalar"]];
function dateText(ms){return new Date(ms).toLocaleString("tr-TR",{dateStyle:"medium",timeStyle:"short"})}
export default function Studio(props){
 const auth=useAuth();
 const session=studioSession(props,auth);
 if(!auth.isLoaded)return <p role="status">Stüdyo oturumu doğrulanıyor…</p>;
 if(!session)return <section className={s.panel}><p role="alert">Oturum değişti. Stüdyoyu güncel hesabınla yeniden aç.</p>
 <button className={s.primary} onClick={()=>window.location.reload()}>Oturumu yenile</button></section>;
 return <Workspace key={session.planId} {...session} demo={props.demo} lang={props.lang} shelf={props.shelf} reviewSample={props.reviewSample} sampleReplies={props.sampleReplies}/>;
}
function Workspace({planId,lang="tr",member,ownerLink=null,demo=false,shelf,reviewSample,sampleReplies}){
 const books=demo?catalog:shelf;
 const router=useRouter();
 const [refreshing,transition]=useTransition();
 const [tab,tabTo]=useState(demo&&reviewSample?"sample":"desk"),[query,setQuery]=useState(""),[request,setRequest]=useState(null),[job,setJob]=useState(null),[stored,setStored]=useState(false),[notice,say]=useState("");
 const [comparison,setComparison]=useState(()=>({positions:new Map()}));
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
 return <main className={s.shell}><aside className={s.rail}><div className={s.brand}><b>K</b><span>Kevser<small>YAYIN EVİ</small></span></div><nav aria-label="Stüdyo">{menus.filter(([id])=>demo||id!=="sample").map(([id,name])=><button key={id} aria-current={tab===id?"page":undefined} onClick={()=>tabTo(id)}>{name}</button>)}{!demo&&<a href={`/${lang}/studyo/sayfam`}>Yayınevi sayfam →</a>}</nav><a href={`/${lang}/profile?sekme=kitaplik`}>Kitaplığa dön ↗</a></aside>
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
 {current&&!period.remaining&&<p role="status">{offer?
   "15 günlük plan sona erdi. Ek süre ilk bitiş tarihinden hesaplanır. Ek sürenin sonuna "+planTimeLeft(offer.end,now)+".":
   "Çalışma süresi sona erdi. EPUB taslaklarınız korunuyor. Çalışma masasından açabilir veya indirebilirsiniz."}</p>}
 {current&&<p>{period.days} günlük plan · {dateText(period.end)} · {planTimeLeft(period.end,now)}</p>}
 <div className={s.buttons}><button className={s.gold} onClick={()=>choose({record:featured})}>Çalışma masasında aç →</button>{current&&offer&&<button onClick={extendPlan}>{period.remaining?"5 gün uzat":"Kalan ek süreyi kullan"} · Yeni bitiş {dateText(offer.end)}</button>}{current&&<button onClick={finishPlan}>Planı tamamla</button>}</div></div><img src={"/eserler/"+featured.cover} alt={(featured.title)+" kitap kapağı"}/></section>:<p role="status">Katalogda açılabilir EPUB bulunamadı. Kendi dosyanızı veya kayıtlı taslağınızı açabilirsiniz.</p>}
 <section className={s.panel}><div className={s.row}><h2>Eser seçimi</h2><input type="search" aria-label="Eser veya yazar ara" value={query} placeholder="Eser veya yazar ara" onChange={e=>setQuery(e.target.value)}/></div>
 <div className={s.shelf}>{filtered.map(b=><div key={studioPlanId(b)} className={s.book}><img src={"/eserler/"+b.cover} alt="" loading="lazy"/><div><strong>{b.title}</strong><small>{b.author} · {b.editionId||b.language.toUpperCase()}</small><div className={s.links}><button onClick={()=>choose({record:b})}>Aç</button><button disabled={!stored||current===b} onClick={()=>start(b)}>{current===b?"Planda":"Plana al"}</button></div></div></div>)}</div>{!filtered.length&&<p>Eşleşen eser bulunamadı.</p>}</section>
 <div ref={desk}><EpubDesk key={member||"guest"} member={member} request={request?.member===member?request:null} dirtyRef={dirty} choose={choose}/></div></div>
 {tab==="translations"&&<TranslationDesk memory={comparison} remember={setComparison} books={books} demo={demo} current={current}/>}
 {demo&&tab==="sample"&&<SampleEdition replies={sampleReplies}/>}
 {tab==="pool"&&(demo?<section className={s.panel}><h2>Şikâyet havuzu</h2><a href="/tr/inceleme-denemesi">Örnek şikâyeti incele →</a></section>:<ReportReview expanded publisherView/>)}
 {tab==="earn"&&<section className={s.panel}><h2>Gelirler</h2><p>Hakediş hesabı henüz bağlı değil. Yorumlu baskılardan ayrılacak katkı paylarının burada izlenmesi planlanıyor.</p></section>}
 {tab==="profile"&&<section className={s.panel}><h2>Profil ve kalıcı dosyalar</h2><p>Başvuru durumunu profilinden takip edebilirsin.</p><a href={`/${lang}/profile?sekme=yayinci`}>Yayıncı profilini aç →</a></section>}
 </div></main>
}

function TranslationDesk({memory,remember,books,demo,current}){
 const source=comparisonSource(memory,books,current);
 const selected=demo?"example":source.selected;
 return <section className={s.panel}>
   <p className={s.kicker}>Yayıncı incelemesi</p>
   <h2>Çeviri önerileri</h2>
   <p>{demo?"Örnek karşılaştırma · Metinler bu deneme için hazırlandı.":"Yalnız seçilen baskıda yayımlanmış okur önerileri gösterilir."} Karşılaştırma EPUB dosyasını değiştirmez.</p>
   {!demo&&<label>Kaynak baskı
     <select value={source.option} onChange={e=>remember({...memory,edition:e.target.value==="plan"?null:e.target.value})}>
       <option value="plan">Çalışma planını izle{current?" · "+current.title+" · "+current.editionId:" · Baskı seçilmedi"}</option>
       <option value="">Baskı seçin</option>
       {books.map(b=><option key={b.editionId} value={b.editionId}>{b.title} · {b.author} · {b.editionId}</option>)}
     </select>
   </label>}
   {!demo&&source.missing&&<p role="status">Seçtiğiniz baskı artık rafta yok. Başka bir baskı seçebilir veya çalışma planını izleyebilirsiniz.</p>}
   {selected?<TranslationList view={memory.positions.get(selected)??{language:"",query:"",anchor:null}}
     update={next=>remember(rememberComparison(memory,selected,next))} key={selected} edition={selected} demo={demo}/>:!books.length&&<p>Rafta uygun bir baskı yok.</p>}
 </section>
}
function TranslationList({view,update,edition,demo}){
 const [groups,set]=useState(null),[revision,reload]=useState(0);
 const start=useRef(null);
 const {language,query,anchor}=view;
 function move(patch){
   const next={...view,anchor:null,...patch};
   update(next);
   if(patch.anchor)requestAnimationFrame(()=>start.current?.scrollIntoView({block:"center"}));
 }
 useEffect(()=>{
   const ctrl=new AbortController();
   studioTranslations(edition,demo,ctrl.signal).then(rows=>{if(!ctrl.signal.aborted)set(rows)})
     .catch(()=>{if(!ctrl.signal.aborted)set(false)});
   return ()=>ctrl.abort();
 },[edition,demo,revision]);
 if(groups===null)return <p role="status">Öneriler yükleniyor…</p>;
 const languages=[...new Set((groups||[]).flatMap(g=>g.rows.map(r=>r.language.trim())))];
 const active=language;
 const matches=compareTranslations(groups||[],active,query);
 const part=comparisonPage(matches,anchor);
 const navigation=part.pages>1&&<nav className={s.buttons} aria-label="Çeviri sayfaları">
   <button disabled={!part.previous} onClick={()=>move({anchor:part.previous})}>← Önceki</button>
   <span>{part.page+1} / {part.pages}</span>
   <button disabled={!part.next} onClick={()=>move({anchor:part.next})}>Sonraki →</button>
 </nav>;
 return <>
   {!demo&&<button className={s.secondary} onClick={()=>{set(null);reload(n=>n+1)}}>Önerileri yenile</button>}
   {!groups?<p role="alert">Öneriler yüklenemedi. Yeniden deneyin.</p>:!groups.length?<p>Bu baskıya henüz çeviri önerilmedi.</p>:<>
     <div className={s.controls}>
       <label>Hedef dil<select value={active} onChange={e=>move({language:e.target.value})}><option value="">Tüm diller</option>
       {active&&!languages.includes(active)&&<option value={active}>{active} · Öneri kalmadı</option>}
       {languages.map(l=><option key={l}>{l}</option>)}</select></label>
       <label>Metin veya bölüm ara<input type="search" value={query} onChange={e=>move({query:e.target.value})}/></label>
     </div>
     <p ref={start} role="status">{matches.length} kaynak metin · {matches.reduce((sum,g)=>sum+g.rows.length,0)} öneri</p>
     {(query||active)&&<button className={s.secondary} onClick={()=>move({query:"",language:""})}>Filtreleri temizle</button>}
     {part.missing&&<p role="status">Önceki öneri artık listede yok. İlk sayfaya dönüldü.</p>}
     {navigation}
     {part.rows.map(g=><article key={g.key} style={{overflowWrap:"anywhere",whiteSpace:"pre-wrap"}}>
       <h3 dir="auto">{g.section}</h3>
       <div className={s.paper}><strong>Kaynak metin</strong><p dir="auto">{g.source}</p></div>
       <div style={{display:"grid",gap:12,gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,245px),1fr))"}}>
         {g.rows.map((r,i)=><div className={s.panel} style={{marginTop:0}} key={r.id}>
           <strong>{r.language} · {i+1}. öneri</strong><p dir="auto">{r.translation}</p>
         </div>)}
       </div>
     </article>)}
     {navigation}
   </>}
 </>;
}

function SampleEdition({replies}){
 const [number,change]=useState(2);
 const standalone=replies?.entries?.[0]?.standalone===true;
 const rows=samplePages(number);
 const added=rows.filter(r=>r.added).length;
 return <section className={s.panel}>
   <p className={s.kicker}>Örnek baskı · Türkçe</p>
   <h2>Suda Kalan Gök</h2>
   <p>Bu küçük örnekte seçilmiş katkıların kitaba hangi sırayla eklendiğini inceleyebilirsiniz. Metinler ve adlar örnektir. Yayın veya dosya aktarımı yapılmaz.</p>
   <p><a href={standalone?"?yanit=dizi":"?yanit=devam"} target="_blank" rel="noopener noreferrer">{standalone?"Tam yanıt dizisini":"Yalnız devam iletisini"} yeni sekmede incele ↗</a></p>
   <div className={s.buttons}>{[2,3].map(n=><button key={n} type="button" className={number===n?s.gold:undefined} aria-pressed={number===n} onClick={()=>change(n)}>{n}. baskı</button>)}</div>
   <p role="status">{rows.length} katkı · {rows.length-added} önceki baskıdan · {added} yeni</p>
   <ol key={number} style={{paddingInlineStart:24}}>
    {rows.map(row=><li key={row.id} style={{paddingBlock:12}}>
     <details open={row.added}>
      <summary style={{cursor:"pointer"}}><strong>{row.title}</strong> · {row.added?"Yeni":"Önceki baskıdan"}</summary>
      <p>{row.byline} · {row.type} · {row.section}</p>
      {row.quote&&<blockquote>{row.quote}</blockquote>}
      {row.paragraphs.map((line,i)=><p key={i}>{line}</p>)}
      {row.id===replies?.parent&&<aside style={{borderInlineStart:"3px solid #bb8c43",paddingInlineStart:16}}>
        <h3>{standalone?"Seçilen devam iletisi":"İzinli yanıt dizisi"} ({replies.entries.length})</h3>
        {standalone?<p>Bu örnekte yalnızca devam iletisi baskıya seçildi. Önceki yanıt bu baskıda yer almıyor.</p>:<p>Katkı sahibinin önerdiği ve yazarlarının izin verdiği yanıtlar konuşma sırasıyla yer alır. Ayrı katkı sayılmazlar.</p>}
        {replies.entries.map((reply,i)=><article key={i} style={{marginInlineStart:reply.continued?20:0}}>
          <strong>{reply.byline} · {reply.standalone?"Devam iletisi":reply.continued?"Yanıta yanıt":"Yanıt"}</strong>
          {reply.paragraphs.map((line,j)=><p key={j}>{line}</p>)}
        </article>)}
      </aside>}
     </details>
    </li>)}
   </ol>
   <a href="/tr/oy-denemesi#secim-kosullari">40 nitelikli katkıdan ilk 20 nasıl seçilir? →</a>
 </section>
}
