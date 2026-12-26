"use client";
import {readerHeaders} from "../lib/readerReplies.mjs";
import {useState,useEffect} from "react";
import {savedImportVisibility,importExample,sourceSession,networks,modes,sourceItems,importTemplate,mergeImports,changeImport} from "../lib/suhufSources.mjs";
import s from "./suhuf.module.css";
export default function SuhufSources({userId,sessionId,page,offline,change}){
 const [network,pick]=useState("youtube"),[links,set]=useState({}),[choices,choose]=useState({});
 const [demo,trial]=useState(true),[busy,lock]=useState(false),[secret,show]=useState(""),[notice,tell]=useState("");
 useEffect(()=>{
   if(offline||!page.revision)return;
   const ctrl=new AbortController();
   fetch("/api/suhuf-import",{headers:readerHeaders(userId,sessionId),signal:ctrl.signal,cache:"no-store"}).then(async r=>{
     if(!r.ok)throw Error();
     const d=await r.json();
     if(!d.offline&&!sourceSession(d.viewer,userId))throw Error();
     if(!d.offline&&!ctrl.signal.aborted){set(Object.fromEntries(d.sources.map(n=>[n.network,n.mode])));trial(false)}
   }).catch(()=>{if(!ctrl.signal.aborted)tell("Bağlantılar yüklenemedi.")});
   return ()=>ctrl.abort();
 },[offline,!!page.revision,userId,sessionId]);
 const mode=choices[network]||links[network]||"draft";
 const [filter,filterBy]=useState("all");
 const items=sourceItems(page.items,network,filter);
 const [isPublic,previewPublic]=useState(true);
 const [decision,decide]=useState(null);
 const {placement,visibleIn:destinations}=importExample(page,network,mode,isPublic,decision);
 const pending=sourceItems(page.items,network,"draft").length;
 async function refresh(){
   if(demo||busy)return;
   lock(true);tell("");
   try{
     const response=await fetch("/api/suhuf",{headers:readerHeaders(userId,sessionId),cache:"no-store"});
     if(!response.ok)throw Error();
     const data=await response.json();
     if(!sourceSession(data.viewer,userId)||!Array.isArray(data.items)||data.page?.handle!==page.handle)throw Error();
     change(current=>mergeImports(current,data.items,network));
     tell(networks[network]+" aktarımları güncellendi.");
   }catch{tell("Aktarımlar yenilenemedi. Mevcut kayıtlar korundu.")}
   finally{lock(false)}
 }
 async function act(action,selection=mode,item=null){
   if(demo||busy)return;
   if((action==="revoke"||action==="connect"&&links[network])&&!window.confirm("Önceki aktarım anahtarı iptal edilsin mi?"))return;
   if(selection==="removed"&&!window.confirm("Bu kayıt Suhuf’tan kaldırılsın mı?"))return;
   lock(true);show("");tell("");
   try{
     const res=await fetch("/api/suhuf-import",{method:"POST",headers:{...readerHeaders(userId,sessionId),"Content-Type":"application/json"},
       body:JSON.stringify({viewer:userId,network,action,mode:selection,previous:item?.placement,id:item?.key.slice(2)})});
     const d=await res.json();
     if(item&&res.status===409){tell("Kayıt değişmiş olabilir. Aktarımları yenileyip tekrar kontrol edin.");return}
     if(!res.ok)throw Error();
     if(item){
       change(current=>changeImport(current,item,selection));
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
    <label>Kaynak<select value={network} onChange={e=>{decide(null);pick(e.target.value);show("");tell("")}}>
      {Object.entries(networks).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <label>Yeni paylaşımlar<select value={mode} onChange={e=>{decide(null);choose({...choices,[network]:e.target.value})}}>
      {Object.entries(modes).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <small>Bu tercih yalnızca yeni aktarımlar için geçerlidir. Önceki gönderiler ve onay bekleyen taslaklar değişmez.</small>
    {!demo&&<p>{links[network]?"Aktarım anahtarı etkin. Kayıtlı tercih · "+modes[links[network]]:"Bu kaynak için etkin aktarım anahtarı yok."}
      {links[network]&&links[network]!==mode&&" Yeni tercih henüz kaydedilmedi."}</p>}
    {!page.visible&&<small>Suhuf sayfanız gizli. Ziyaretçiler bu paylaşımları göremez.</small>}
    {!page.tabs.includes(network)&&<small>Kaynak sekmesi gizli. İçerikler ana akışta da gizlenir.</small>}
    {demo?<section style={{width:"100%",border:"1px solid currentColor",borderRadius:12,padding:14,boxSizing:"border-box"}}>
      <strong>Bu paylaşım nerede görünür?</strong>
      <p>{networks[network]} · Örnek gönderi</p>
      <label><input type="checkbox" checked={isPublic} onChange={e=>{decide(null);previewPublic(e.target.checked)}}/> Kaynaktan herkese açık olarak geldi</label>
      <p role="status">{destinations[0]==="draft"?"Taslaklarınıza gelir. Siz onaylayana kadar ziyaretçiler göremez.":destinations.length?
        "Ziyaretçilerin göreceği yerler · "+destinations.map(tab=>tab==="posts"?"Suhuf ana akışı":networks[tab]+" sekmesi").join(" ve "):
        "Bu ayarlarla ziyaretçilere gösterilmez."}</p>
      <div role="group" aria-label="Örnek gönderinin görünürlüğü">
       {placement!=="only"&&<button type="button" onClick={()=>decide("only")}>Yalnız {networks[network]} sekmesinde göster</button>}
       {placement!=="both"&&<button type="button" onClick={()=>decide("both")}>İki yerde de göster</button>}
       {placement!=="draft"&&<button type="button" onClick={()=>decide("draft")}>Taslağa al</button>}
       {decision&&<button type="button" onClick={()=>decide(null)}>Örneği sıfırla</button>}
      </div>
      <small>Yalnızca önizleme. Hesap bağlanmaz, tercih kaydedilmez.</small>
    </section>:<>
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
    {!demo&&<button type="button" onClick={refresh}>Aktarımları yenile</button>}
    <label>Aktarımlar<select value={filter} onChange={e=>filterBy(e.target.value)}>
      <option value="all">Tümü</option><option value="draft">Onay bekleyenler ({pending})</option><option value="sent">Onaylananlar</option>
    </select></label>
    {!demo&&!items.length&&<p>Bu seçimde gösterilecek aktarım yok.</p>}
    {items.map(i=><section key={i.key}><strong>{i.placement==="draft"?"Onay bekliyor":"Aktarıldı"} · {i.title}</strong>
      <p>{savedImportVisibility(page,i)}</p>
      <p>{i.body}</p><a href={i.link} target="_blank" rel="noreferrer">Kaynağı aç</a>
      {Object.entries({...modes,draft:"Taslağa al",removed:"Kaldır"}).filter(([k])=>i.placement!==k).map(([k,label])=>
        <button disabled={demo} key={k} onClick={()=>act("placement",k,i)}>{label}</button>)}
    </section>)}
   </fieldset>
 </details>
}
