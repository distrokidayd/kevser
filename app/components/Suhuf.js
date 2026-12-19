"use client";
import {useState,useEffect} from "react";
import {useAuth} from "@clerk/nextjs";
import {tabs,shiftTab,pageInput} from "../lib/suhuf.mjs";
import s from "./suhuf.module.css";
const initial={handle:"",name:"",bio:"",two:true,theme:"paper",visible:false,tabs:["posts"],hidden:[],revision:0};
export default function Suhuf({handle}){
 const {userId,isLoaded}=useAuth();
 if(!isLoaded&&!handle)return null;
 return <Profile key={JSON.stringify([userId,handle])} handle={handle}/>;
}
function Profile({handle}){
 const [page,set]=useState(null),[status,tell]=useState(""),[all,expand]=useState(false);
 const [tab,choose]=useState(null),[offline,trial]=useState(false),[busy,lock]=useState(false);
 const edit=!handle;
 useEffect(()=>{
   const c=new AbortController();
   fetch("/api/suhuf"+(handle?"?handle="+encodeURIComponent(handle):""),{cache:"no-store",signal:c.signal})
   .then(async r=>{
     if(!r.ok)throw Error(r.status===401?"Suhuf sayfanızı düzenlemek için giriş yapın.":r.status===404?"Bu sayfa görüntülenemiyor.":"Sayfa yüklenemedi.");
     const d=await r.json();
     if(!c.signal.aborted){
       trial(!!d.offline);
       set(handle?d:{...initial,...d.page,items:d.items||[]});
     }
   }).catch(e=>{if(!c.signal.aborted)tell(e.message)});
   return ()=>c.abort();
 },[handle]);
 if(!page)return <main className={s.page}><p>{status||"Suhuf hazırlanıyor…"}</p></main>;
 const active=page.tabs.includes(tab)?tab:page.tabs[0];
 const items=page.items.filter(i=>i.section===active&&(edit||!page.hidden?.includes(i.key)));
 function update(change){set(prev=>({...prev,...change}));tell("")}
 async function save(){
   if(!pageInput(page)){tell("Adınızı ve 3–32 karakterlik kullanıcı adını kontrol edin. Küçük Latin harfleri, rakam ve alt çizgi kullanın.");return}
   lock(true);
   try{
     const {items,...payload}=page;
     const res=await fetch("/api/suhuf",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
     const data=await res.json();
     if(!res.ok)throw Error(data.error||"Kaydedilemedi.");
     update({revision:data.revision});tell("Kaydedildi.");
   }catch(e){tell(e.message)}finally{lock(false)}
 }
 return <main className={s.page} data-theme={page.theme}>
   <header className={s.cover}><div>
     <small>KEVSER　 /　 SUHUF</small>
     <h1>{page.name||"Suhuf sayfam"}</h1>
     <strong>@{page.handle||"kullanıcı"}</strong>
     <p>{page.bio}</p>
   </div></header>
   {edit&&<details className={s.settings} open>
     <summary>Sayfamı düzenle · {page.visible?"Herkese açık":"Gizli"}</summary>
     {offline&&<p>Görünüm denemesi · Değişiklikler kaydedilmez ve yayımlanmaz.</p>}
     <fieldset disabled={busy}>
      <label>Görünen ad<input maxLength={80} value={page.name} onChange={e=>update({name:e.target.value})}/></label>
      <label>Kullanıcı adı<input disabled={!!page.revision} maxLength={32} value={page.handle} placeholder="kollektif" onChange={e=>update({handle:e.target.value.toLowerCase()})}/></label>
      <label>Tema<select value={page.theme} onChange={e=>update({theme:e.target.value})}>
        <option value="paper">Kâğıt</option><option value="night">Gece</option><option value="rose">Gül</option>
      </select></label>
      <label>Hakkımda<textarea value={page.bio} maxLength={500} onChange={e=>update({bio:e.target.value})}/></label>
      <label><input type="checkbox" checked={page.two} onChange={e=>update({two:e.target.checked})}/> İki sütun</label>
      <label><input type="checkbox" checked={page.visible} onChange={e=>update({visible:e.target.checked})}/> Sayfam herkese açık olsun</label>
      <section><b>Sekmeler</b> · İlk görünür sekme açılış sayfanızdır.
       {[...page.tabs,...Object.keys(tabs).filter(t=>!page.tabs.includes(t))].map(t=><div key={t}>
        <label><input type="checkbox" checked={page.tabs.includes(t)} onChange={e=>update({tabs:e.target.checked?[...page.tabs,t]:page.tabs.filter(k=>k!==t)})}/> {tabs[t]}</label>
        {page.tabs.includes(t)&&[-1,1].map(n=><button key={n} aria-label={tabs[t]+(n<0?" yukarı":" aşağı")} disabled={!page.tabs[page.tabs.indexOf(t)+n]} onClick={()=>update({tabs:shiftTab(page.tabs,t,n)})}>{n<0?"↑":"↓"}</button>)}
       </div>)}
      </section>
      {!offline&&<button onClick={save}>Ayarları kaydet</button>}
      <span role="status">{status}</span>
     </fieldset>
   </details>}
   <nav>{page.tabs.map(k=><button key={k} aria-pressed={active===k} onClick={()=>{choose(k);expand(false)}}>{tabs[k]}</button>)}</nav>
   <div className={s.feed} data-two={page.two}>
    {(all?items:items.slice(0,6)).map(i=><article key={i.key}>
     <small>{tabs[i.section]} {i.added&&" · "+new Date(i.added).toLocaleDateString("tr-TR")}</small>
     <h2 dir="auto">{i.title}</h2><p dir="auto">{i.body}</p>
     {edit&&<label><input type="checkbox" disabled={busy} checked={page.hidden.includes(i.key)} onChange={e=>update({hidden:e.target.checked?[...page.hidden,i.key]:page.hidden.filter(k=>k!==i.key)})}/> Ziyaretçilerden gizle</label>}
    </article>)}
    {!items.length&&<p>{active?"Bu bölümde henüz paylaşım yok.":"Görünür sekme yok."}</p>}
    {!all&&items.length>6&&<button onClick={()=>expand(true)}>Tümünü göster</button>}
   </div>
 </main>;
}
