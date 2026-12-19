"use client";
import {useState} from "react";

export default function ReplyAuthor({reply,onSaved}){
 const rows=[reply,...(reply.series||[])];
 const version=JSON.stringify(rows.map(row=>[row.id,row.author_revision]));
 return <Nomination key={version} rows={rows} onSaved={onSaved}/>;
}

function Nomination({rows,onSaved}){
 const [chosen,setChosen]=useState(()=>new Set(rows.filter(r=>r.author_nomination).map(r=>r.id)));
 const [busy,lock]=useState(false),[message,tell]=useState("");
 const changed=rows.some(r=>chosen.has(r.id)!==r.author_nomination);
 async function save(e){
   e.preventDefault();
   if(busy||!changed)return;
   lock(true);tell("");
   try{
     const res=await fetch("/api/respond-to-reply",{method:"POST",headers:{"Content-Type":"application/json"},
       body:JSON.stringify({id:rows[0].id,choices:rows.map(row=>({
         id:row.id,revision:row.author_revision,selected:chosen.has(row.id)
       }))})});
     const result=await res.json();
     if(!result.ok){tell(result.error);return}
     try{await onSaved();tell("Öneri kaydedildi.")}
     catch{tell("Öneri kaydedildi. Güncel yanıtı görmek için sayfayı yenileyin.")}
   }catch{tell("İşlem doğrulanamadı.")}
   finally{lock(false)}
 }
 return <details style={{padding:16,marginBlock:18,border:"1px solid #c8ab74",borderRadius:10}}>
   <summary style={{cursor:"pointer",fontWeight:600}}>Katkımla birlikte baskıya öner · {rows.filter(r=>r.author_nomination).length} seçili</summary>
   <form onSubmit={save}>
     <p>Katkınız seçilirse yayıncı bu yanıtları da değerlendirir. Önerdiğiniz veya önerisini kaldırdığınız yanıtların sahipleri bilgilendirilir.</p>
     <fieldset disabled={busy} style={{border:0,padding:0}}>
       {rows.length>1&&<button type="button" onClick={()=>setChosen(new Set(chosen.size===rows.length?[]:rows.map(r=>r.id)))}>
         {chosen.size===rows.length?"Seçimleri kaldır":"Tüm diziyi seç"}</button>}
       {rows.map((row,i)=><label key={row.id} style={{display:"block",marginBlock:12}}>
         <input type="checkbox" checked={chosen.has(row.id)} onChange={e=>{
           const next=new Set(chosen);
           if(e.target.checked)next.add(row.id);else next.delete(row.id);
           setChosen(next);tell("");
         }}/>{" "}<strong>{i?"Devam "+i:"İlk yanıt"}</strong> · {row.content.slice(0,110)}{row.content.length>110?"…":""}
       </label>)}
       <button disabled={!changed}>{busy?"Kaydediliyor…":"Öneriyi kaydet"} ({chosen.size})</button>
     </fieldset>
     <span role="status">{message}</span>
   </form>
 </details>;
}
