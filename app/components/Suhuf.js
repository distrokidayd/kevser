"use client";
import {readerHeaders} from "../lib/readerReplies.mjs";
import {workUrl,languageNames} from "../lib/classicLabels";
import {flushSync} from "react-dom";
import {useState,useEffect} from "react";
import {useAuth} from "@clerk/nextjs";
import {tabs,shiftTab,pageInput} from "../lib/suhuf.mjs";
import SuhufQuote,{QuoteDialog} from "./SuhufQuote";
import SuhufShare from "./SuhufShare";
import {videoId} from "../lib/suhufSources.mjs";
import SuhufMedia from "./SuhufMedia";
import SuhufSources from "./SuhufSources";
import SuhufComposer from "./SuhufComposer";
import {kinds,postOrder,visitorItems,sharedTarget,watchSuhuf,invalidateSuhuf} from "../lib/suhufPosts.mjs";
import s from "./suhuf.module.css";
const initial={font:"serif",motion:false,tint:null,handle:"",name:"",bio:"",two:true,theme:"paper",visible:false,tabs:["posts"],hidden:[],revision:0};
const slots={avatar:"Profil fotoğrafı",cover:"Kapak görseli",wallpaper:"Arka plan"};
async function prepare(file,slot){
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>16*1024*1024)throw Error();
 const img=await createImageBitmap(file);
 try{
   const canvas=document.createElement("canvas");
   const scale=Math.min(1,(slot==="avatar"?480:1920)/Math.max(img.width,img.height));
   canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
   const ctx=canvas.getContext("2d");ctx.fillStyle="#fffaf2";ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(img,0,0,canvas.width,canvas.height);
   for(const quality of [.89,.75,.6,.45]){
     const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",quality));
     if(blob&&blob.size<=1048576)return blob;
   }
   throw Error();
 }finally{img.close()}
}
export default function Suhuf({handle}){
 const {userId,isLoaded,sessionId}=useAuth();
 if(!isLoaded&&!handle)return null;
 return <Profile userId={userId} sessionId={sessionId} key={JSON.stringify([userId,sessionId,handle])} handle={handle}/>;
}
function Profile({handle,userId,sessionId}){
 const [page,set]=useState(null),[status,tell]=useState(""),[all,expand]=useState(false);
 const [tab,choose]=useState(null),[offline,trial]=useState(false),[busy,lock]=useState(false);
 const [pictures,put]=useState({}),[urls,show]=useState({}),[paused,pause]=useState(false);
 const [visitor,preview]=useState(false),[entry,write]=useState(null);
 const [quote,startQuote]=useState(null),[receipt,confirmQuote]=useState("");
 const [scope,setScope]=useState(null);
 const [destination,jump]=useState(null);
 const [placeholderHeight,keepHeight]=useState(0);
 const edit=!handle&&!visitor;
 useEffect(()=>{
   const next=Object.fromEntries(Object.entries(pictures).map(([k,v])=>[k,URL.createObjectURL(v)]));
   show(next);
   return ()=>Object.values(next).forEach(src=>URL.revokeObjectURL(src));
 },[pictures]);
 useEffect(()=>{
   return watchSuhuf(handle,window,signal=>{
   fetch("/api/suhuf"+(handle?"?handle="+encodeURIComponent(handle):""),{cache:"no-store",headers:handle?{}:readerHeaders(userId,sessionId),signal})
   .then(async r=>{
     if(!r.ok)throw Error(r.status===401?"Suhuf sayfanızı düzenlemek için giriş yapın.":r.status===404?"Bu sayfa görüntülenemiyor.":"Sayfa yüklenemedi.");
     const d=await r.json();
     if(!signal.aborted){
       if(!handle&&!d.offline&&d.viewer!==userId)throw Error("Oturum değişti. Sayfayı yenileyin.");
       if(handle){tell("");keepHeight(0)}
       trial(!!d.offline);
       setScope(handle?null:d.scope);
       set(handle?d:{...initial,...d.page,items:d.items||[]});
     }
   }).catch(e=>{if(!signal.aborted){if(handle){set(null);keepHeight(0)}tell(e.message)}});
   },()=>flushSync(()=>{keepHeight(document.documentElement.scrollHeight);set(null);tell("");jump(null)}));
 },[handle]);
 useEffect(()=>{
   if(!handle||!page)return;
   function follow(){
     const hash=window.location.hash;
     const target=sharedTarget(page,hash);
     jump(old=>!hash?null:old?.hash===hash&&old.found===!!target?old:{hash,found:!!target});
     if(hash){choose(target?.section||null);expand(!!target)}
   }
   follow();
   window.addEventListener("hashchange",follow);
   return ()=>window.removeEventListener("hashchange",follow);
 },[handle,page]);
 useEffect(()=>{
   if(destination?.found&&all)document.getElementById(destination.hash.slice(1))?.scrollIntoView({block:"center"});
 },[destination,all]);
 const dialog=quote&&userId?<QuoteDialog page={page} draft={quote} userId={userId} sessionId={sessionId}
   close={message=>{startQuote(null);confirmQuote(message)}}/>:null;
 const notice=receipt&&<p role="status">{receipt} <a href="/tr/suhuf">Suhuf sayfama git →</a></p>;
 if(!page)return <main className={s.page} style={placeholderHeight?{minHeight:placeholderHeight}:undefined}>{dialog}<p>{status||"Suhuf hazırlanıyor…"}</p>{notice}</main>;
 const active=page.tabs.includes(tab)?tab:page.tabs[0];
 const items=postOrder(edit?page.items.filter(i=>i.section===active&&(!i.network||page.tabs.includes(i.network))):visitorItems(page,active));
 function update(change){set(prev=>({...prev,...change}));tell("")}
 function src(slot){
   if(!page[slot])return null;
   return urls[slot]||("/api/suhuf?asset="+slot+"&v="+page.revision+(handle?"&handle="+encodeURIComponent(handle):"&scope="+encodeURIComponent(scope)));
 }
 async function picture(slot,file){
   if(!file){
     put(prev=>Object.fromEntries(Object.entries(prev).filter(([k])=>k!==slot)));
     update({[slot]:false});return;
   }
   lock(true);
   try{
     const image=await prepare(file,slot);
     put(prev=>({...prev,[slot]:image}));update({[slot]:true});
   }catch{tell("Görsel hazırlanamadı. 16 MiB altında JPEG, PNG veya WebP seçin.")}
   finally{lock(false)}
 }
 async function save(){
   if(!pageInput(page)){tell("Adınızı ve 3–32 karakterlik kullanıcı adını kontrol edin. Küçük Latin harfleri, rakam ve alt çizgi kullanın.");return}
   lock(true);
   try{
     const {items,...payload}=page;
     const form=new FormData();
     form.set("profile",JSON.stringify({...payload,viewer:userId}));
     for(const [slot,img] of Object.entries(pictures))form.set(slot,img,slot+".jpg");
     const res=await fetch("/api/suhuf",{method:"POST",headers:readerHeaders(userId,sessionId),body:form});
     const data=await res.json();
     if(!res.ok)throw Error(data.error||"Kaydedilemedi.");
     invalidateSuhuf(window);
     put({});update({revision:data.revision});tell("Kaydedildi.");
   }catch(e){tell(e.message)}finally{lock(false)}
 }
 return <main className={s.page} data-theme={page.theme} data-font={page.font}>{dialog}
   <div className={s.wall} aria-hidden="true" data-moving={page.motion&&!paused} style={{backgroundColor:page.tint||undefined,backgroundImage:src("wallpaper")?"url("+src("wallpaper")+")":undefined}}/>
   {!handle&&<div className={s.bar}><button disabled={busy||!!entry} onClick={()=>{preview(!visitor);choose(null);expand(false)}}>{visitor?"Düzenleyiciye dön":"Ziyaretçi olarak gör"}</button></div>}
   {visitor&&!page.visible?<div className={s.settings}>Sayfa gizli. Ziyaretçiler paylaşımlarınızı göremez.</div>:<>
   <header className={s.cover} style={src("cover")?{backgroundImage:"linear-gradient(95deg,#f6e5cb 3%,#f6e5cbd9 34%,transparent 90%),url("+src("cover")+")"}:{}}><div>
     {src("avatar")&&<img className={s.avatar} alt="" src={src("avatar")}/>} 
     <small>KEVSER　 /　 SUHUF</small>
     <h1>{page.name||"Suhuf sayfam"}</h1>
     <strong>@{page.handle||"kullanıcı"}</strong>
     <p>{page.bio}</p>
     {handle&&<SuhufShare handle={page.handle} title={page.name}/>}
     {page.motion&&<button onClick={()=>pause(!paused)}>{paused?"Hareketi başlat":"Hareketi durdur"}</button>}
   </div></header>
   {edit&&<details className={s.settings} open>
     <summary>Sayfamı düzenle · {page.visible?"Herkese açık":"Gizli"}</summary>
     {offline&&<p>Görünüm denemesi · Değişiklikler kaydedilmez ve yayımlanmaz.</p>}
     <fieldset disabled={busy||!!entry}>
      <label>Görünen ad<input maxLength={80} value={page.name} onChange={e=>update({name:e.target.value})}/></label>
      <label>Kullanıcı adı<input disabled={!!page.revision} maxLength={32} value={page.handle} placeholder="kollektif" onChange={e=>update({handle:e.target.value.toLowerCase()})}/></label>
      <label>Tema<select value={page.theme} onChange={e=>update({theme:e.target.value})}>
        <option value="paper">Kâğıt</option><option value="night">Gece</option><option value="rose">Gül</option>
      </select></label>
      <label>Yazı karakteri<select value={page.font} onChange={e=>update({font:e.target.value})}>
        <option value="serif">Klasik</option><option value="sans">Modern</option><option value="mono">Daktilo</option>
      </select></label>
      <section className={s.pictures}>
       {Object.entries(slots).map(([key,label])=><div key={key}><label>{label}
         <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)picture(key,file)}}/></label>
         {page[key]&&<button onClick={()=>picture(key,null)}>Kaldır</button>}</div>)}
       <div><label>Zemin rengi<input type="color" value={page.tint||"#e3c289"} onChange={e=>update({tint:e.target.value})}/></label>
       <button onClick={()=>update({tint:null})}>Temaya dön</button></div>
       <label><input type="checkbox" checked={page.motion} onChange={e=>update({motion:e.target.checked})}/> Hareketli arka plan</label>
      </section>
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
   {edit&&<SuhufSources sessionId={sessionId} userId={userId} page={page} offline={offline} change={transform=>set(prev=>({...prev,items:transform(prev.items)}))}/>}
   <nav>{page.tabs.map(k=><button key={k} disabled={!!entry} aria-pressed={active===k} onClick={()=>{if(handle&&window.location.hash)history.replaceState(history.state,"",location.pathname+location.search);jump(null);choose(k);expand(false)}}>{tabs[k]}</button>)}</nav>
   {destination&&!destination.found&&<p role="status">Paylaşılan içerik şu anda görüntülenemiyor. Sayfanın açık bölümlerini inceleyebilirsiniz.</p>}
   {edit&&active==="books"&&<section className={s.settings} aria-label="Kitaplığımın görünürlüğü">
     <strong role="status">{items.length} mühürlü eser · {visitorItems(page,"books").length} tanesi ziyaretçilere görünür</strong>
     <p>Burada yalnızca mühürle hesabınıza eklediğiniz eserler yer alır. Mühür kodunuz paylaşılmaz.</p>
     <p>{page.visible?"Tek bir kitabı gizlemek için kartındaki “Ziyaretçilerden gizle” seçeneğini işaretleyip ayarlarınızı kaydedin.":"Sayfanız gizli olduğu için kitaplığınızı yalnızca siz görebilirsiniz."}</p>
   </section>}
   {edit&&active==="posts"&&!entry&&<div className={s.bar}>
     <button disabled={busy||(!offline&&!page.revision)} onClick={()=>write({section:"posts",key:"p-"+crypto.randomUUID(),kind:"note",title:"",body:"",source:"",pinned:false,published:false,revision:0})}>＋ Gönderi oluştur</button>
     {!offline&&!page.revision&&<small> Önce sayfa ayarlarınızı kaydedin.</small>}
   </div>}
   {entry&&<SuhufComposer scope={scope} sessionId={sessionId} userId={userId} entry={entry} offline={offline} cancel={()=>write(null)} done={saved=>{
     update({items:[saved,...page.items.filter(i=>i.key!==saved.key)]});write(null);expand(true);
   }}/>}
   {notice}
   <div className={s.feed} data-two={page.two}>
    {(all?items:items.slice(0,6)).map(i=><article key={i.section+"-"+i.key} id={i.section+"-"+i.key}>
     <small>{i.pinned?"★ Sabit · ":""}{(i.section==="posts"||i.network)&&!i.published?"Taslak · ":""}{kinds[i.kind]||tabs[i.section]} {i.added&&" · "+new Date(i.added).toLocaleDateString("tr-TR")}</small>
     <h2 dir="auto">{i.title}</h2><SuhufMedia scope={scope} item={i}/>{i.kind==="quote"?<blockquote dir="auto">{i.body}</blockquote>:<p dir="auto">{i.body}</p>}
     {i.section==="works"&&i.editions?.map(e=><p key={e.id+e.role}>
       <a href={workUrl("tr",e.work,e.language,e.id)}>{e.role} · {languageNames[e.language]||e.language} · Kitap sayfasına git →</a>
     </p>)}
     {videoId(i.network,i.link)&&<iframe loading="lazy" title={i.title||"YouTube videosu"} style={{width:"100%",aspectRatio:"16 / 9",border:0,borderRadius:10}}
       src={"https://www.youtube-nocookie.com/embed/"+videoId(i.network,i.link)} referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture" allowFullScreen/>}
     {i.network&&<a href={i.link} target="_blank" rel="noreferrer">{tabs[i.network]} ↗</a>}
     {!i.network&&i.section==="posts"&&<SuhufQuote start={draft=>{confirmQuote("");startQuote(draft)}} item={i} allow={!!handle}/>}
     {handle&&<SuhufShare handle={page.handle} title={i.title||page.name} item={i}/>}
     {i.source&&<cite>{i.source}</cite>}
     {edit&&!i.network&&i.section==="posts"&&<button disabled={busy||!!entry} onClick={()=>{write(i);window.scrollTo({top:0,behavior:"smooth"})}}>Düzenle</button>}
     {edit&&<label><input type="checkbox" disabled={busy} checked={page.hidden.includes(i.key)} onChange={e=>update({hidden:e.target.checked?[...page.hidden,i.key]:page.hidden.filter(k=>k!==i.key)})}/> Ziyaretçilerden gizle</label>}
    </article>)}
    {!items.length&&<p>{active?"Bu bölümde henüz paylaşım yok.":"Görünür sekme yok."}</p>}
    {!all&&items.length>6&&<button onClick={()=>expand(true)}>Tümünü göster</button>}
   </div>
 </>}</main>;
}
