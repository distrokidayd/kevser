"use client";
import {useState,useEffect,useRef} from "react";
import {useAuth} from "@clerk/nextjs";
import {samePolicy,canConfirmRound,policyForm,watchSelectionReview,roundImpact,recommendedGroups,replyReview} from "../lib/roundImpact.mjs";
import ReaderMedia from "./ReaderMedia";

const mediaNames={video:"Video",audio:"Ses kaydı",image:"Görsel"};
function Candidate({entry,scores,slug,mediaEnabled,replyPlayback}){
  const groups=recommendedGroups(entry.recommendedReplies||[]);
  const media=Object.hasOwn(mediaNames,entry.type);
  return <details style={{marginBlock:10,overflowWrap:"anywhere"}}>
    <summary style={{cursor:"pointer"}}>
      {media&&<strong>{mediaNames[entry.type]} · </strong>}
      {entry.author||"Katkı sahibi"} · Asıl puan {entry.score.toLocaleString("tr-TR")}
      {scores&&<span style={{color:"#195d51"}}> · Genel puan {scores[entry.id]?.toLocaleString("tr-TR")??"alınamadı"}</span>}
      {" · "}{entry.excerpt??entry.content.slice(0,120)}
      {groups.length>0&&<span style={{display:"block",color:"#195d51",marginBlock:5}}>
        {entry.recommendedReplies.length} yanıt önerisi
        {groups.some(g=>!g.hasRoot)&&<strong style={{color:"#853c13"}}> · İlk yanıtı önerilmeyen devam var</strong>}
      </span>}
    </summary>
    <p dir="auto" style={{whiteSpace:"pre-wrap"}}>{entry.content}</p>
    {media&&(mediaEnabled?<ReaderMedia entry={entry} slug={slug}/>:<p>Medya yalnız ayrı test ortamında açılabilir.</p>)}
    {entry.recommendedReplies?.length>0&&<section>
      <h4>Katkı sahibinin baskıya önerdiği yanıtlar ({entry.recommendedReplies.length})</h4>
      {groups.map((group,index)=>
      <section key={group.id} style={{border:"1px solid #bf9356",borderRadius:12,padding:14,marginBlock:16}}>
        <strong>Yanıt dizisi {index+1} · {group.rows.length} öneri</strong>
        {!group.hasRoot&&<p>İlk yanıt baskıya önerilmedi. Yalnız seçilen devamlar gösteriliyor.</p>}
        {group.rows.map(r=><article key={r.id} style={{borderLeft:"2px solid #bf9356",paddingLeft:12}}>
        <small>{r.author||"Üye"} · {r.root?"Devam":"İlk yanıt"} · {new Date(r.createdAt).toLocaleDateString("tr-TR")}</small>
        {r.title&&<h5 dir="auto" lang={r.language||undefined}>{r.title}</h5>}
        {r.summary&&<p dir="auto" lang={r.language||undefined}>{r.summary}</p>}
        <p dir="auto" style={{whiteSpace:"pre-wrap"}} lang={r.language||undefined}>{r.content}</p>
        {r.media&&(replyPlayback?
          r.media==="audio"?<audio controls preload="none" style={{maxWidth:"100%"}} src={"/api/reply-media?id="+encodeURIComponent(r.id)}/>:
          <video controls playsInline preload="none" style={{maxWidth:"100%",maxHeight:360}} src={"/api/reply-media?id="+encodeURIComponent(r.id)}/>:
          <small>Bu ortamda yanıt medyası oynatılamıyor.</small>)}
        {r.legacyAnswer&&<p>Katkı sahibinin karşılığı · {r.legacyAnswer}</p>}
      </article>)}
      </section>)}
    </section>}
  </details>;
}

export default function SelectionAdmin(){
  const {isLoaded,userId,sessionId}=useAuth();
  if(!isLoaded||!userId||!sessionId)return null;
  return <SelectionReview key={JSON.stringify([userId,sessionId])} sessionId={sessionId}/>;
}

function SelectionReview({sessionId}){
  const candidates=useRef(null);
  const [slug,setSlug]=useState("");
  const [data,setData]=useState(null);
  const [draft,setDraft]=useState({});
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const [revision,setRevision]=useState(0);
  const [approval,setApproval]=useState(null);
  const ready=canConfirmRound(data,slug);
  const confirmed=ready&&approval===data;
  const [expanded,setExpanded]=useState(false);
  useEffect(()=>watchSelectionReview(window,document,()=>setApproval(null),()=>{
    setData(null);
    setNotice("Sayfaya geri döndünüz. Güncel listeyi yeniden kontrol edin.");
    setRevision(n=>n+1);
  }),[]);
  useEffect(()=>{
    const controller=new AbortController();
    setData(null);
    setApproval(null);
    async function load(){
      const result=await fetch("/api/admin/selection?book="+encodeURIComponent(slug),{signal:controller.signal,cache:"no-store",headers:{"x-kevser-session":sessionId}});
      if(result.status===403)return;
      if(!result.ok)throw Error();
      const snapshot=await result.json();
      if(!controller.signal.aborted){
        if(slug&&snapshot.selected!==slug)throw Error();
        setData(snapshot);
        setDraft(previous=>policyForm(snapshot.policy,previous).pending);
      }
    }
    load().catch(()=>{if(!controller.signal.aborted)setData(false)});
    return ()=>controller.abort();
  },[slug,revision,sessionId]);
  async function save(event){
    event.preventDefault();
    if(data.readOnly||busy||!changed||conflicts.length)return;
    setBusy(true);
    try{
      const result=await fetch("/api/admin/selection",{method:"POST",headers:{"Content-Type":"application/json","x-kevser-session":sessionId},
        body:JSON.stringify({...(available?{minimumMain:Number(main),minimumOverall:Number(overall)}:{}),floor:Number(floor),version:data.policy.changed_at})});
      if(result.status===409)setNotice("Ayar başka bir oturumda değişti. Güncel değeri kontrol edin.");
      else if(!result.ok)throw Error();
      else {setDraft({});setNotice("Seçim ayarları kaydedildi.")}
      setRevision(n=>n+1);
    }catch{setNotice("Kaydetme doğrulanamadı. Tekrar deneyin.")}
    finally{setBusy(false)}
  }
  async function record(){
    if(data.readOnly||!confirmed||busy||changed||document.hidden)return;
    setApproval(null);
    setBusy(true);
    try{
      const response=await fetch("/api/admin/selection",{method:"POST",headers:{"Content-Type":"application/json","x-kevser-session":sessionId},
        body:JSON.stringify({action:"record",published:true,slug:data.selected,version:data.round.version})});
      if(response.status===409)setNotice("Seçim değişti. Yeni listeyi inceleyip tekrar onaylayın.");
      else if(!response.ok)throw Error();
      else setNotice((await response.json()).edition+". baskı kaydedildi.");
      setRevision(n=>n+1);
    }catch{setNotice("Kayıt doğrulanamadı. Güncel listeyi kontrol edin.");setRevision(n=>n+1)}
    finally{setBusy(false)}
  }
  if(data===false)return <button onClick={()=>setRevision(n=>n+1)}>Baskı ayarlarını yeniden yükle</button>;
  if(!data)return null;
  const {saved,values:{main,overall,floor},conflicts}=policyForm(data.policy,draft);
  function edit(key,value){
    setDraft(previous=>policyForm(data.policy,{...previous,[key]:{base:previous[key]?.base??saved[key],value}}).pending);
    setApproval(null);setNotice("");
  }
  const labels={main:"Asıl puan",overall:"Genel puan",floor:"Silme baremi"};
  const outdated=data.round&&!samePolicy(data.round,data.policy);
  const r=outdated?null:data.round;
  const replies=replyReview(r?.selected||[]);
  const impact=roundImpact(r,Number(floor));
  const available=data.policy.minimum_main!=null&&data.policy.minimum_overall!=null;
  const limitsChanged=available&&(main===""||overall===""||Number(main)!==data.policy.minimum_main||Number(overall)!==data.policy.minimum_overall);
  const changed=limitsChanged||Number(floor)!==data.policy.removal_floor;
  return <details open={expanded} onToggle={event=>{setExpanded(event.currentTarget.open);if(!event.currentTarget.open)setApproval(null)}} style={{background:"#fffefa",color:"#153931",padding:18,marginBlock:16,borderRadius:12}}>
    <summary style={{cursor:"pointer"}}>Baskı seçimi ve silme baremi</summary>
    <form onSubmit={save}>
      <fieldset disabled={busy||!available||data.readOnly}>
        <legend>Nitelikli katkı koşulları</legend>
        <label>En az asıl puan <input type="number" min="0" max="2147483647" required value={main} onChange={e=>{edit("main",e.target.value)}}/></label>
        <label> veya en az genel puan <input type="number" min="0" max="2147483647" required value={overall} onChange={e=>{edit("overall",e.target.value)}}/></label>
        <p>Koşullardan biri yeterlidir. Baskı sırası yalnızca asıl puana göre belirlenir.</p>
        {!available&&<p>Önerilen eşikler gösteriliyor. Veritabanı güncellemesi bekleniyor.</p>}
      </fieldset>
      <label>Tüm kitaplar için alt barem <input type="number" disabled={busy} min="-2147483648" max="-1" required value={floor} onChange={e=>{edit("floor",e.target.value)}}/></label>
      {data.readOnly&&<p>Deneme modunda baremi değiştirebilir ve etkisini inceleyebilirsiniz. Ayarlar ve baskılar kaydedilmez.</p>}
      {changed&&<button type="button" disabled={busy} onClick={()=>{setDraft({});setApproval(null);setNotice("")}}>Kayıtlı değere dön</button>}
      {changed&&!limitsChanged&&r?.remaining===0&&!impact&&<p role="status">Deneme hesaplanamadı. Geçerli bir negatif tam sayı girin. Sorun sürerse baskı verilerinin güncellenmesi gerekir.</p>}
      {changed&&!limitsChanged&&impact&&<aside aria-live="polite" style={{padding:16,background:"#fff2d1",borderRadius:12,marginBlock:12}}>
        <strong>{data.books.find(book=>book.slug===data.selected)?.title} · Kaydedilmemiş barem denemesi</strong>
        <p>{impact.cutoff===null?"Otomatik silme uygulanmaz.":"Silme sınırı "+impact.cutoff.toLocaleString("tr-TR")+" puan."} Silinecek katkı sayısı kayıtlı baremle {r.flagged}, denemede {impact.excluded.length}.</p>
        <p>{impact.carried} katkı kalır. Sonraki eşik {r.nextThreshold} olarak korunur. {impact.needed} yeni katkı gerekir.</p>
        {impact.excluded.length>0&&<details><summary>Etkilenen katkılar</summary>{impact.excluded.map(item=><Candidate key={item.id} entry={item} slug={data.selected} mediaEnabled={data.mediaEnabled} replyPlayback={data.replyPlayback}/>)}</details>}
      </aside>}
      {conflicts.map(key=><aside key={key} style={{padding:12,background:"#fff2d1",marginBlock:10}}>
        <p role="alert">{labels[key]} değişti. Kayıtlı değer {saved[key]}, sizin girdiğiniz değer {draft[key].value||"boş"}.</p>
        <button type="button" onClick={()=>edit(key,saved[key])}>Kayıtlı değeri kullan</button>{" "}
        <button type="button" onClick={()=>setDraft(prev=>({...prev,[key]:{...prev[key],base:saved[key]}}))}>Girdiğim değeri koru</button>
      </aside>)}
      {!data.readOnly&&<button disabled={busy||!changed||conflicts.length>0}>Seçim ayarlarını kaydet</button>}
    </form>
    <p role="status">{notice}</p>
    {outdated&&<p role="alert">Seçim ayarları liste hazırlanırken değişti. Onay için güncel listeyi yükleyin. <button type="button" disabled={busy} onClick={()=>setRevision(n=>n+1)}>Listeyi yenile</button></p>}
    {data.books.length>0&&<label>Eser <select disabled={busy} value={data.issue==="missing"?"":data.selected} onChange={e=>{setNotice("");setApproval(null);setData(null);setSlug(e.target.value)}}>
        {data.issue==="missing"&&<option disabled value="">Başka bir eser seçin</option>}
        {data.books.map(book=><option key={book.slug} value={book.slug}>{book.author} — {book.title}</option>)}
      </select></label>}
    {!r&&!outdated&&<p role="status">
      {data.issue==="empty"?"Katalogda henüz eser yok.":data.issue==="missing"?"Seçtiğiniz eser artık listede yok. Başka bir eser seçebilirsiniz.":"Bu eserin seçim listesi yüklenemedi. Başka bir eser seçebilir veya tekrar deneyebilirsiniz."}{" "}
      <button type="button" disabled={busy} onClick={()=>setRevision(n=>n+1)}>Listeyi yenile</button>
    </p>}
    {r && <>
      <details style={{marginBlock:16,padding:14,background:"#f5f1e7",borderRadius:10}}>
        <summary style={{cursor:"pointer"}}>Geçmiş baskıların seçim kayıtları {data.history && "("+data.history.length+")"}</summary>
        {!data.history?<p>Kayıtlar yüklenemedi. <button disabled={busy} onClick={()=>setRevision(n=>n+1)}>Yeniden dene</button></p>:
         !data.history.length?<p>Bu eser için henüz katkılı baskı kaydı yok.</p>:
         data.history.map(h=><article key={h.edition} style={{borderTop:"1px solid #cfc7b6",marginTop:12}}>
          <h4>{h.edition}. baskı · {h.book_selection_entries?.[0]?.count??"—"} katkı seçildi</h4>
          <p>Kayıt tarihi · {new Date(h.published_at).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"})} (Türkiye saati)</p>
          <p>Seçim eşiği {h.threshold} katkı. Yayımlanan katkıların o tarihteki ortalaması {h.selection_mean==null?"kayıtlı değil":Number(h.selection_mean).toLocaleString("tr-TR")}.</p>
          <p>{h.cutoff==null?(h.selection_mean==null?"Silme bilgisi kayıtlı değil.":"Otomatik silme uygulanmadı."):"Silme sınırı "+Number(h.cutoff).toLocaleString("tr-TR")+" puandı."}</p>
          <p>Sonraki baskının eşiği · {h.carried} devreden + 40 yeni = <strong>{h.carried+40} katkı</strong>. Silinen katkılar bu eşiği düşürmez.</p>
         </article>)}
      </details>
      <h3>{r.edition}. baskı önizlemesi · {r.waiting} / {r.threshold} {available?"nitelikli katkı":"katkı"}</h3>
      {changed&&<p>Aşağıdaki liste kayıtlı ayarlara göre hesaplandı.</p>}
      {r.remaining>0?<p>İlk {r.places} çalışmanın seçimi için {r.remaining} katkı daha gerekiyor.</p>:<>
        <p>Yayımlanmış katkılar ve adayların puan ortalaması {r.mean.toLocaleString("tr-TR")}. Sonraki eşik {r.nextThreshold}.</p>
        <p>{r.cutoff===null?"Bu turda otomatik silme uygulanmaz.":"Silme sınırı "+r.cutoff+" puan. Sınırda veya altında kalan "+r.flagged+" bekleyen katkı var."}</p>
        {replies.total>0&&<aside style={{background:"#f5f1e7",borderLeft:"4px solid #ab773c",padding:14,marginBlock:14}}>
          <strong>Baskıya önerilen yanıtlar · {replies.total}</strong>
          <p>Bu sayı ana katkı sayısına eklenmez. Öneri, yanıt sahibinin yayımlama izni yerine geçmez.</p>
          {replies.continuations>0&&<div>
            <p>{replies.continuations} devam yanıtı için dizinin ilk yanıtı önerilmedi. İlgili katkıları inceleyin.</p>
            {replies.ranks.map(rank=><button type="button" key={rank} style={{margin:4}} onClick={()=>{
              const item=candidates.current?.children[rank-1]?.querySelector("details");
              if(!item)return;
              item.open=true;
              item.querySelector("summary")?.focus({preventScroll:true});
              item.querySelector("summary")?.scrollIntoView({block:"center"});
            }}>{rank}. katkıya git</button>)}
          </div>}
        </aside>}
        {data.scores&&r.selected.length>0&&<p>Sıralamada yalnız asıl puan kullanılır. Genel puan, liste açılırken alınan yanıt oylarını da içerir. Yanıtların net puanı sıfır veya eksiyse “--” gösterilir.</p>}
        <ol key={JSON.stringify([data.selected,r.edition,r.version])} ref={candidates}>{r.selected.map(row=><li key={row.id}><Candidate entry={row} scores={data.scores} slug={data.selected} mediaEnabled={data.mediaEnabled} replyPlayback={data.replyPlayback}/></li>)}</ol>
        {r.excluded.length>0 && <details><summary>Seçimden çıkarılacak kayıtlar ({r.excluded.length})</summary>
          {r.excluded.map(row=><Candidate key={row.id} entry={row} slug={data.selected} mediaEnabled={data.mediaEnabled} replyPlayback={data.replyPlayback}/>)}
        </details>}
        {!data.readOnly&&!changed&&<><p>Bu işlem yayımlanmış baskıyı Kevser’e kaydeder. Seçilen katkılar oylamadan çıkar ve sınırdaki kayıtlar arşivlenir.</p>
        {!ready&&<p role="alert">Seçim listesi doğrulanamadı. <button type="button" disabled={busy} onClick={()=>setRevision(n=>n+1)}>Listeyi yenile</button></p>}
        <label><input type="checkbox" disabled={busy||!ready} autoComplete="off" checked={confirmed} onChange={event=>setApproval(event.target.checked&&ready?data:null)}/> Bu listedeki katkılarla {r.edition}. baskının yayımlandığını doğruluyorum.</label>
        <button disabled={!confirmed||busy||changed} onClick={record}>Yayımlanan baskıyı kaydet</button>
        </>}
      </>}
      <small>Önizleme kayıtlı baremi kullanır. Burada yapılan hesaplama katkıları yayımlamaz veya silmez.</small>
    </>}
  </details>
}
