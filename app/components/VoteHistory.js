"use client";
import {useEffect,useState} from "react";

const date=day=>day.split("-").reverse().join(".");
const score=value=>(value>0?"+":"")+value.toLocaleString("tr-TR");
const label=d=>date(d.day)+" · Açılış "+score(d.opening)+" · En yüksek "+score(d.high)+" · En düşük "+score(d.low)+" · Kapanış "+score(d.closing);

export default function VoteHistory({id}){
 const [history,setHistory]=useState(null),[index,select]=useState(null),[attempt,retry]=useState(0);
 useEffect(()=>{
   const controller=new AbortController();
   fetch("/api/vote-history?id="+encodeURIComponent(id),{signal:controller.signal,cache:"no-store"})
     .then(res=>{if(!res.ok)throw Error();return res.json()})
     .then(result=>{if(!controller.signal.aborted)setHistory(result)})
     .catch(()=>{if(!controller.signal.aborted)setHistory({error:true})});
   return ()=>controller.abort();
 },[id,attempt]);
 if(!history)return <p role="status">Puan geçmişi yükleniyor…</p>;
 if(history.error)return <p>Puan geçmişi yüklenemedi. <button onClick={()=>{setHistory(null);retry(attempt+1)}}>Tekrar dene</button></p>;
 if(!history.enabled)return <p>Günlük puan geçmişi henüz etkinleştirilmedi.</p>;
 const days=history.days;
 if(!days.length)return <p>Henüz kaydedilmiş puan değişimi yok.</p>;
 const current=days[index]||days[days.length-1];
 const max=Math.max(...days.map(d=>d.high)),min=Math.min(...days.map(d=>d.low));
 const y=v=>10+(max-v)*148/Math.max(1,max-min);
 return <section aria-label="Günlük net puan mum grafiği" style={{maxWidth:780,margin:"28px auto"}}>
   <h3>Günlük net puan</h3>
   <small>İstanbul saatiyle puanın değiştiği son 14 gün · Yeşil yükseliş, kırmızı düşüş, gri değişim yok</small>
   <div style={{overflowX:"auto",marginBlock:12}}>
     <div style={{display:"flex",minWidth:days.length*46,background:"#fffdf7",paddingBlock:6}}>
       {days.map(d=>{
         const color=d.closing>d.opening?"#087654":d.closing<d.opening?"#b33137":"#56626b";
         const a=y(d.opening),b=y(d.closing);
         return <button key={d.day} title={label(d)} aria-label={label(d)} aria-pressed={current===d}
           onClick={()=>select(days.indexOf(d))} onFocus={()=>select(days.indexOf(d))}
           style={{flex:1,minWidth:46,maxWidth:100,background:current===d?"#f3ead5":"transparent",color:"#163d48",fontSize:12,padding:"3px 0"}}>
           <svg aria-hidden="true" width="100%" height="170" style={{display:"block"}}>
             <line x1="50%" x2="50%" y1={y(d.high)} y2={y(d.low)} stroke={color} strokeWidth="2"/>
             <rect x="50%" transform="translate(-8 0)" y={Math.min(a,b)} width="16" height={Math.max(2,Math.abs(a-b))} fill={color}/>
           </svg>
           {date(d.day).slice(0,5)}
         </button>
       })}
     </div>
   </div>
   <div aria-live="polite">{label(current)}</div>
 </section>;
}
