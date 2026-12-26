"use client";
import {useAuth} from "@clerk/nextjs";
import {useEffect,useRef,useState} from "react";
import {nominationSummary,readerHeaders} from "../lib/readerReplies.mjs";

export default function ReplyAuthor({reply,onSaved}){
 const {userId,sessionId,isLoaded}=useAuth();
 if(!isLoaded||!userId||!sessionId)return null;
 return <SessionProposal key={JSON.stringify([userId,sessionId,reply.id])} {...{reply,onSaved,userId,sessionId}}/>;
}

function SessionProposal({reply,onSaved,userId,sessionId}){
 const rows=[reply,...(reply.series||[])];
 const version=JSON.stringify(rows.map(row=>[row.id,row.author_revision]));
 const [receipt,report]=useState("");
 return <>
   <Nomination userId={userId} sessionId={sessionId} key={version} rows={rows} onSaved={onSaved} report={report}/>
   <div role="status">{receipt}</div>
 </>;
}

function Nomination({rows,onSaved,report,userId,sessionId}){
 const [chosen,setChosen]=useState(()=>new Set(rows.filter(r=>r.author_nomination).map(r=>r.id)));
 const [busy,lock]=useState(false),[message,tell]=useState("");
 const pending=useRef(null);
 useEffect(()=>()=>pending.current?.abort(),[]);
 const {added,removed,notify}=nominationSummary(rows,chosen,userId);
 const changed=added+removed>0;
 const [stale,setStale]=useState(false);
 function select(next){setChosen(next);tell("");report("")}
 async function refresh(){
   lock(true);
   try{await onSaved();setStale(false);tell("Dizi yenilendi. Seçimlerinizi kontrol edin.")}
   catch{tell("Dizi yenilenemedi. Lütfen tekrar deneyin.")}
   finally{lock(false)}
 }
 async function save(e){
   e.preventDefault();
   if(busy||pending.current||stale||!changed)return;
   const controller=new AbortController();
   pending.current=controller;
   lock(true);tell("");
   try{
     const res=await fetch("/api/respond-to-reply",{method:"POST",signal:controller.signal,headers:{...readerHeaders(userId,sessionId),"Content-Type":"application/json"},
       body:JSON.stringify({id:rows[0].id,choices:rows.map(row=>({
         id:row.id,revision:row.author_revision,selected:chosen.has(row.id)
       }))})});
     const result=await res.json();
     if(controller.signal.aborted)return;
     if(!result.ok){setStale(!!result.refresh);tell(result.error);return}
     report("Baskı önerisi kaydedildi. Seçili yanıt sayısı "+chosen.size+".");
     setStale(true);
     try{await onSaved()}
     catch{tell("Güncel yanıtlar yüklenemedi.")}
   }catch{if(controller.signal.aborted)return;setStale(true);tell("İşlem doğrulanamadı. Önce güncel diziyi kontrol edin.")}
   finally{pending.current=null;lock(false)}
 }
 return <details style={{padding:16,marginBlock:18,border:"1px solid #c8ab74",borderRadius:10}}>
   <summary style={{cursor:"pointer",fontWeight:600}}>Katkımla birlikte baskıya öner · {chosen.size} seçili{changed&&!stale?" · Kaydedilmedi":""}</summary>
   <form onSubmit={save}>
     <p>Katkınız seçilirse yayıncı bu yanıtları da değerlendirir. Önerdiğiniz veya önerisini kaldırdığınız yanıtların sahipleri bilgilendirilir.</p>
     <fieldset disabled={busy||stale} style={{border:0,padding:0}}>
       {rows.length>1&&<button type="button" onClick={()=>select(new Set(chosen.size===rows.length?[]:rows.map(r=>r.id)))}>
         {chosen.size===rows.length?"Seçimleri kaldır":"Tüm diziyi seç"}</button>}
       {rows.map((row,i)=><label key={row.id} style={{display:"block",marginBlock:12}}>
         <input type="checkbox" checked={chosen.has(row.id)} onChange={e=>{
           const next=new Set(chosen);
           if(e.target.checked)next.add(row.id);else next.delete(row.id);
           select(next);
         }}/>{" "}<strong>{i?"Devam "+i:"İlk yanıt"}</strong> · {row.content.slice(0,110)}{row.content.length>110?"…":""}
       </label>)}
       {changed&&<p role="status">Eklenecek {added} · Geri çekilecek {removed} · Bilgilendirilecek üye {notify}</p>}
       <button disabled={!changed}>{busy?"Kaydediliyor…":"Öneriyi kaydet"} ({chosen.size})</button>
     </fieldset>
     {stale&&<button type="button" disabled={busy} onClick={refresh}>Diziyi yenile</button>}
     <span role="status">{message}</span>
   </form>
 </details>;
}
