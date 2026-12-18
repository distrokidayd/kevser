"use client";
import {useState} from "react";
export default function ReplyAuthor({reply,onSaved}){
 const [answer,write]=useState(reply.author_answer||"");
 const [nominate,mark]=useState(reply.author_nomination);
 const [busy,lock]=useState(false),[message,tell]=useState("");
 async function save(e){
   e.preventDefault();
   if(busy)return;
   lock(true);tell("");
   try{
     const res=await fetch("/api/respond-to-reply",{method:"POST",headers:{"Content-Type":"application/json"},
       body:JSON.stringify({id:reply.id,answer,nominate,revision:reply.author_revision})});
     const result=await res.json();
     if(!result.ok){tell(result.error);return}
     try{await onSaved();tell("Kaydedildi.")}
     catch{tell("Kaydedildi. Güncel yanıtı görmek için sayfayı yenileyin.")}
   }catch{tell("İşlem doğrulanamadı.")}
   finally{lock(false)}
 }
 return <form onSubmit={save}>
   <label>Katkı sahibi olarak karşılık ver
     <textarea rows={5} disabled={busy} style={{width:"100%",display:"block",marginBlock:12}} value={answer} onChange={e=>write(e.target.value)}/>
   </label>
   <label><input type="checkbox" checked={nominate} disabled={busy} onChange={e=>mark(e.target.checked)}/> Bu yanıtı katkımla birlikte sonraki baskıya öner</label>
   <p>Öneriniz yayıncı tarafından değerlendirilir.</p>
   <button disabled={busy||(answer.trim()===(reply.author_answer||"")&&nominate===reply.author_nomination)}>Kaydet</button>
   <span role="status"> {message}</span>
 </form>
}
