"use client";
import {useAuth} from "@clerk/nextjs";
import {useEffect,useState} from "react";

export default function ReportReview(){
  const {userId}=useAuth();
  const [snapshot,setSnapshot]=useState(null);
  const [revision,refresh]=useState(0);
  useEffect(()=>{
    if(!userId)return;
    const controller=new AbortController();
    fetch("/api/get-reports",{cache:"no-store",signal:controller.signal}).then(async res=>{
      if([401,403].includes(res.status)){
        if(!controller.signal.aborted)setSnapshot(null);
        return;
      }
      if(!res.ok)throw Error();
      const {reports}=await res.json();
      if(!controller.signal.aborted)setSnapshot({userId,revision,reports});
    }).catch(()=>{if(!controller.signal.aborted)setSnapshot({userId,revision,error:true})});
    return ()=>controller.abort();
  },[userId,revision]);
  if(!userId||snapshot?.userId!==userId)return null;
  const loading=snapshot.revision!==revision;
  return <details style={{background:"#fffdf6",color:"#173d37",padding:18,borderRadius:12,marginBlock:12,overflowWrap:"anywhere"}}>
    <summary style={{cursor:"pointer"}}>Şikâyet incelemesi {snapshot.reports&&"("+snapshot.reports.length+")"}</summary>
    <button type="button" disabled={loading} onClick={()=>refresh(n=>n+1)}>Listeyi yenile</button>
    {loading?<p>Yükleniyor…</p>:snapshot.error?<p role="alert">Kayıtlar yüklenemedi.</p>:!snapshot.reports.length?<p>Şikâyet bulunmuyor.</p>:
      snapshot.reports.map(r=><details key={r.id} style={{marginBlock:14}}>
        <summary style={{cursor:"pointer"}}>{r.kind} · {r.status} · {r.yes} onay, {r.no} ret</summary>
        <blockquote dir="auto" style={{whiteSpace:"pre-wrap"}}>{r.text||"İçeriğe ulaşılamadı."}</blockquote>
        <p><strong>Şikâyet gerekçesi</strong> · {r.reason||"Belirtilmemiş"}</p>
        {r.voted&&<p>Oyunuz kaydedildi.</p>}
        {r.deadline&&<p>İtiraz süresinin sonu · {new Date(r.deadline).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"})} (Türkiye saati)</p>}
        {r.appeal&&<p><strong>Katkı sahibinin itirazı</strong> · {r.appeal.reason}</p>}
      </details>)}
  </details>;
}
