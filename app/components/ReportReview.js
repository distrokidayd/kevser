"use client";
import {readerHeaders} from "../lib/readerReplies.mjs";
import {useAuth} from "@clerk/nextjs";
import {useEffect,useState} from "react";
import ReaderMedia from "./ReaderMedia";

import {reviewList,publisherQueue} from "../lib/reportReview.mjs";

export default function ReportReview({expanded=false,appealsOnly=false,publisherView=false}){
  const {userId,sessionId,isLoaded}=useAuth();
  return isLoaded&&userId&&sessionId?<MemberReview sessionId={sessionId} key={JSON.stringify([userId,sessionId,appealsOnly])} userId={userId} expanded={expanded} publisherView={publisherView} appealsOnly={appealsOnly}/>:null;
}
function ReviewPanel({children}){
  const [visible,setVisible]=useState(false);
  return <details onToggle={e=>setVisible(e.currentTarget.open)} style={{marginBlock:14}}>
    {children(visible)}
  </details>;
}

function MemberReview({userId,sessionId,expanded,appealsOnly,publisherView}){
  const [scope,setScope]=useState("all");
  const [open,setOpen]=useState(expanded);
  const [snapshot,setSnapshot]=useState(null);
  const [revision,refresh]=useState(0);
  const [choice,choose]=useState(null);
  const [busy,setBusy]=useState(false);
  const [notice,tell]=useState("");
  async function submit(){
    if(busy||!choice)return;
    setBusy(true);
    tell("");
    try{
      const response=await fetch(choice.appealId?"/api/admin/resolve-appeal":"/api/vote-report",{method:"POST",headers:{...readerHeaders(userId,sessionId),"Content-Type":"application/json"},body:JSON.stringify(choice)});
      const data=await response.json();
      if(choice.appealId){
        tell(data.success?(data.status==="accepted"?"İtiraz kabul edildi. Katkı yeniden görünür.":"İtiraz reddedildi. Katkı askıda kaldı."):data.error);
        return;
      }
      tell(data.success?({pending:"Oyunuz kaydedildi.",suspended:"İkinci onayla katkı askıya alındı.",rejected:"İkinci ret oyuyla şikâyet kapandı."}[data.status]):data.error);
    }catch{tell("Karar kaydı doğrulanamadı. Güncel listeyi kontrol edin.");}
    finally{choose(null);setBusy(false);refresh(n=>n+1);}
  }
  useEffect(()=>{
    if(!userId||!open)return;
    const controller=new AbortController();
    fetch("/api/get-reports",{cache:"no-store",headers:{...readerHeaders(userId,sessionId)},signal:controller.signal}).then(async res=>{
      if([401,403].includes(res.status)){
        if(!controller.signal.aborted)setSnapshot({userId,revision,denied:true});
        return;
      }
      if(!res.ok)throw Error();
      const {reports,canResolve}=await res.json();
      if(!controller.signal.aborted)setSnapshot({userId,revision,reports:reviewList(reports,appealsOnly),canResolve});
    }).catch(()=>{if(!controller.signal.aborted)setSnapshot({userId,revision,error:true})});
    return ()=>controller.abort();
  },[userId,sessionId,revision,open,appealsOnly]);
  const loading=snapshot?.revision!==revision;
  const rows=publisherQueue(snapshot?.reports||[],publisherView?scope:"all");
  return <details open={open} onToggle={e=>{
    const next=e.currentTarget.open;
    setOpen(next);
    if(!next){choose(null);setSnapshot(null);tell("")}
  }} style={{background:"#fffdf6",color:"#173d37",padding:18,borderRadius:12,marginBlock:12,overflowWrap:"anywhere"}}>
    <summary style={{cursor:"pointer"}}>{appealsOnly?"İtirazlar":"Şikâyet incelemesi"} {snapshot?.reports&&"("+snapshot.reports.length+")"}</summary>
    <button type="button" disabled={loading||busy} onClick={()=>{choose(null);refresh(n=>n+1)}}>Listeyi yenile</button>
    {publisherView&&!loading&&snapshot?.reports&&<label style={{display:"inline-block",margin:10}}>Şikâyetler{" "}
      <select value={scope} disabled={busy} onChange={e=>{choose(null);setScope(e.target.value)}}>
        <option value="all">Tümü ({snapshot.reports.length})</option>
        <option value="available">Oy verebileceklerim ({publisherQueue(snapshot.reports,"available").length})</option>
        <option value="voted">Oy verdiklerim ({publisherQueue(snapshot.reports,"voted").length})</option>
      </select>
    </label>}
    <p role="status">{notice}</p>
    {loading?<p>Yükleniyor…</p>:snapshot.denied?<p role="alert">İnceleme yetkisi gerekiyor.</p>:snapshot.error?<p role="alert">Kayıtlar yüklenemedi.</p>:!snapshot.reports.length?<p>{appealsOnly?"İtiraz bulunmuyor.":"Şikâyet bulunmuyor."}</p>:
      !rows.length?<p>Bu seçimde şikâyet bulunmuyor.</p>:rows.map(r=><ReviewPanel key={r.id}>{visible=><>
        <summary style={{cursor:"pointer"}}>{r.kind} · {r.status} · {r.yes} onay, {r.no} ret</summary>
        {r.created_at&&<p>Şikâyet tarihi · {new Date(r.created_at).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"})} (Türkiye saati)</p>}
        <blockquote dir="auto" style={{whiteSpace:"pre-wrap"}}>{r.text||"İçeriğe ulaşılamadı."}</blockquote>
        {visible&&r.mediaType&&<div>
          <strong>{{video:"Şikâyete konu video",audio:"Şikâyete konu ses kaydı",image:"Şikâyete konu görsel"}[r.mediaType]}</strong>
          <ReaderMedia reviewer={userId} reviewSession={sessionId} reportId={r.id} entry={{id:r.content_id,type:r.mediaType}}/>
        </div>}
        <p><strong>Şikâyet gerekçesi</strong> · {r.reason||"Belirtilmemiş"}</p>
        {r.voted&&<p>Oyunuz kaydedildi.</p>}
        {r.canVote && (choice?.reportId===r.id ? <div>
          <p>{choice.decision==="approve"?"Şikâyeti onaylıyorsunuz. İkinci onayda "+(r.kind==="Yanıt"?"yalnızca yanıt":"katkı")+" askıya alınır.":"Şikâyeti reddediyorsunuz. İkinci ret oyunda dosya kapanır."}</p>
          <button type="button" disabled={busy} onClick={submit}>Kararı kaydet</button>{" "}
          <button type="button" disabled={busy} onClick={()=>choose(null)}>Vazgeç</button>
        </div>:<div>
          <button type="button" disabled={busy} onClick={()=>choose({reportId:r.id,decision:"approve"})}>Şikâyeti onayla</button>{" "}
          <button type="button" disabled={busy} onClick={()=>choose({reportId:r.id,decision:"reject"})}>Şikâyeti reddet</button>
        </div>)}
        {r.deadline&&<p>İtiraz süresinin sonu · {new Date(r.deadline).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"})} (Türkiye saati)</p>}
        {r.appeal&&<p><strong>{r.kind} sahibinin itirazı</strong> · {r.appeal.reason}</p>}
        {snapshot.canResolve && r.pendingAppeal && (choice?.appealId===r.appeal.id ? <div>
          <p>{choice.action==="accept"?"İtirazı kabul ederseniz içerik yeniden görünür olacak.":"İtirazı reddederseniz içerik askıda kalacak."} Bu karar kesinleşecek.</p>
          <button type="button" disabled={busy} onClick={submit}>Kararı kesinleştir</button>{" "}
          <button type="button" disabled={busy} onClick={()=>choose(null)}>Vazgeç</button>
        </div>:<div>
          <button type="button" disabled={busy} onClick={()=>choose({appealId:r.appeal.id,action:"accept"})}>İtirazı kabul et</button>{" "}
          <button type="button" disabled={busy} onClick={()=>choose({appealId:r.appeal.id,action:"reject"})}>İtirazı reddet</button>
        </div>)}
      </>}</ReviewPanel>)}
  </details>;
}
