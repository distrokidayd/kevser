"use client";
import {useState,useEffect} from "react";
import {networks,modes} from "../lib/suhufSources.mjs";
import s from "./suhuf.module.css";
export default function SuhufSources({page,offline,change}){
 const [network,pick]=useState("youtube"),[links,set]=useState({}),[choices,choose]=useState({});
 const [demo,trial]=useState(true),[busy,lock]=useState(false),[secret,show]=useState(""),[notice,tell]=useState("");
 useEffect(()=>{
   if(offline||!page.revision)return;
   const ctrl=new AbortController();
   fetch("/api/suhuf-import",{signal:ctrl.signal,cache:"no-store"}).then(async r=>{
     if(!r.ok)throw Error();
     const d=await r.json();
     if(!d.offline&&!ctrl.signal.aborted){set(Object.fromEntries(d.sources.map(n=>[n.network,n.mode])));trial(false)}
   }).catch(()=>{if(!ctrl.signal.aborted)tell("Bağlantılar yüklenemedi.")});
   return ()=>ctrl.abort();
 },[offline,!!page.revision]);
 const mode=choices[network]||links[network]||"draft";
 const items=page.items.filter(i=>i.section===network&&i.network===network);
 async function act(action,selection=mode,item=null){
   if(demo||busy)return;
   if((action==="revoke"||action==="connect"&&links[network])&&!window.confirm("Önceki aktarım anahtarı iptal edilsin mi?"))return;
   if(selection==="removed"&&!window.confirm("Bu kayıt Suhuf’tan kaldırılsın mı?"))return;
   lock(true);show("");tell("");
   try{
     const res=await fetch("/api/suhuf-import",{method:"POST",headers:{"Content-Type":"application/json"},
       body:JSON.stringify({network,action,mode:selection,id:item?.key.slice(2)})});
     const d=await res.json();
     if(!res.ok)throw Error();
     if(item){
       const rest=page.items.filter(i=>i.key!==item.key);
       if(selection!=="removed"){
         const next={...item,placement:selection,published:selection!=="draft"};
         rest.push(next);if(selection==="both")rest.push({...next,section:"posts"});
       }
       change(rest);
     }else{
       set(prev=>({...prev,[network]:action==="revoke"?null:selection}));
       if(d.token)show(d.token);
     }
     tell("Kaydedildi.");
   }catch{tell("Kaydedilemedi. Bağlantınızı kontrol edin.")}
   finally{lock(false)}
 }
 return <details className={s.settings} onToggle={e=>{if(!e.currentTarget.open)show("")}}>
   <summary>Sosyal hesaplar · IFTTT</summary>
   <fieldset disabled={busy}>
    <label>Kaynak<select value={network} onChange={e=>{pick(e.target.value);show("");tell("")}}>
      {Object.entries(networks).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <label>Yeni paylaşımlar<select value={mode} onChange={e=>choose({...choices,[network]:e.target.value})}>
      {Object.entries(modes).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    {!page.tabs.includes(network)&&<small>Kaynak sekmesi gizli. İçerikler ana akışta da gizlenir.</small>}
    {demo?<p>Tercih önizlemesi · Bağlantı kurulmaz ve ayarlar kaydedilmez.</p>:<>
      <button onClick={()=>act("connect")}>{links[network]?"Anahtarı yenile":"Aktarım anahtarı oluştur"}</button>
      {links[network]&&<><button onClick={()=>act("mode")}>Tercihi kaydet</button><button onClick={()=>act("revoke")}>Bağlantıyı kes</button></>}
    </>}
    {secret&&<section>
      <p>Bu anahtar yalnızca bir kez gösterilir. Kendi IFTTT hesabınızda saklayın.</p>
      <label>POST adresi<input readOnly value={window.location.origin+"/api/suhuf-import"}/></label>
      <label>Authorization başlığı<input readOnly type="password" autoComplete="off" value={"Bearer "+secret}/></label>
      <button onClick={()=>navigator.clipboard.writeText("Bearer "+secret).then(()=>tell("Başlık kopyalandı."),()=>tell("Kopyalama izni yok."))}>Başlığı kopyala</button>
      <button onClick={()=>show("")}>Anahtarı gizle</button>
    </section>}
    <p role="status">{notice}</p>
    {items.map(i=><section key={i.key}><strong>{i.placement==="draft"?"Onay bekliyor":"Aktarıldı"} · {i.title}</strong>
      <p>{i.body}</p><a href={i.link} target="_blank" rel="noreferrer">Kaynağı aç</a>
      {Object.entries({...modes,draft:"Taslağa al",removed:"Kaldır"}).filter(([k])=>i.placement!==k).map(([k,label])=>
        <button disabled={demo} key={k} onClick={()=>act("placement",k,i)}>{label}</button>)}
    </section>)}
   </fieldset>
 </details>
}
