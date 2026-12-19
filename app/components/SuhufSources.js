"use client";
import {useState,useEffect} from "react";
import {networks,modes,sourceItems,importTemplate} from "../lib/suhufSources.mjs";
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
 const [filter,filterBy]=useState("all");
 const items=sourceItems(page.items,network,filter);
 const pending=sourceItems(page.items,network,"draft").length;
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
    <details style={{width:"100%"}}>
      <summary>{networks[network]} aktarımını nasıl kurarım?</summary>
      <p>Kendi IFTTT hesabınızda {networks[network]} paylaşımını tetikleyici olarak seçin. Webhooks işleminde POST ve application/json kullanın. X-Kevser-Key başlığına yalnızca bu kaynağın anahtarını koyun.</p>
      <p>Örnekteki bağlantı, başlık ve metin alanlarını tetikleyicinin ilgili değerleriyle değiştirin. Kullanmadığınız başlık ve metni boş bırakabilirsiniz.</p>
      <pre style={{whiteSpace:"pre-wrap"}}>{importTemplate(network)}</pre>
      <p>review ile gelenler taslak olur. Sadece herkese açık gönderilerden oluşan kaynaklarda otomatik yayımlama için visibility değerini public yapın. Hedef sekmeyi sayfa ayarlarından görünür hâle getirin.</p>
      <p>Bağlantıyı kesmek gelecek aktarımları durdurur. Önceki paylaşımları tek tek kaldırabilir veya sekmeyi gizleyebilirsiniz.</p>
    </details>
    {secret&&<section>
      <p>Bu anahtar yalnızca bir kez gösterilir. Kendi IFTTT hesabınızda saklayın.</p>
      <label>POST adresi<input readOnly value={window.location.origin+"/api/suhuf-import"}/></label>
      <label>X-Kevser-Key başlığı<input readOnly type="password" autoComplete="off" value={secret}/></label>
      <button onClick={()=>navigator.clipboard.writeText(secret).then(()=>tell("Başlık kopyalandı."),()=>tell("Kopyalama izni yok."))}>Başlığı kopyala</button>
      <button onClick={()=>show("")}>Anahtarı gizle</button>
    </section>}
    <p role="status">{notice}</p>
    <label>Aktarımlar<select value={filter} onChange={e=>filterBy(e.target.value)}>
      <option value="all">Tümü</option><option value="draft">Onay bekleyenler ({pending})</option><option value="sent">Yayımlananlar</option>
    </select></label>
    {items.map(i=><section key={i.key}><strong>{i.placement==="draft"?"Onay bekliyor":"Aktarıldı"} · {i.title}</strong>
      <p>{i.body}</p><a href={i.link} target="_blank" rel="noreferrer">Kaynağı aç</a>
      {Object.entries({...modes,draft:"Taslağa al",removed:"Kaldır"}).filter(([k])=>i.placement!==k).map(([k,label])=>
        <button disabled={demo} key={k} onClick={()=>act("placement",k,i)}>{label}</button>)}
    </section>)}
   </fieldset>
 </details>
}
