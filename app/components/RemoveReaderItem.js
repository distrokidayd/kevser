"use client";
import {useAuth} from "@clerk/nextjs";
import {readerHeaders} from "../lib/readerReplies.mjs";
import {useState,useRef} from "react";
export default function RemoveReaderItem({main,reply,onRemoved}){
 const {userId,sessionId,isLoaded}=useAuth();
 if(!isLoaded||!userId||!sessionId)return null;
 return <Removal key={JSON.stringify([userId,sessionId,main,reply])} {...{userId,sessionId,main,reply,onRemoved}}/>;
}
function Removal({userId,sessionId,main,reply,onRemoved}){
 const dialog=useRef(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 async function remove(){
   if(busy)return;
   setBusy(true);setError("");
   try{
     const res=await fetch("/api/withdraw-reader-item",{method:"POST",headers:{...readerHeaders(userId,sessionId),"Content-Type":"application/json"},
       body:JSON.stringify({main,reply,kind:reply?"reply":"main",confirm:true})});
     const data=await res.json();
     if(!res.ok||!data.ok){setError(data.error||"Silme doğrulanamadı.");return}
     if(!dialog.current)return;
     dialog.current.close();
     onRemoved();
   }catch{setError("Silme doğrulanamadı. Lütfen listeyi yenileyin.")}
   finally{setBusy(false)}
 }
 const red={background:"#922e45",color:"white",border:0,padding:"8px 16px",borderRadius:8,cursor:"pointer"};
 return <>
   <button type="button" style={red} onClick={()=>{setError("");dialog.current.showModal()}}>Sil</button>
   <dialog ref={dialog} aria-label="Silme onayı" onCancel={e=>{if(busy)e.preventDefault()}}
     style={{maxWidth:"min(360px,80vw)",border:"1px solid #bc9351",borderRadius:15,background:"#fffaf0",padding:24,color:"#102b39"}}>
     <h3>{reply?"Yanıtınız silinsin mi?":"Katkınız ve tüm yanıtları silinsin mi?"}</h3>
     <p>{reply?"Yalnız bu yanıt silinir. Dizideki diğer iletiler kalır.":"Bağlı tüm yanıtlar da silinir ve sahiplerine bildirim gider."}</p>
     <p role="alert">{error}</p>
     <button type="button" autoFocus disabled={busy} onClick={()=>dialog.current.close()}>Hayır</button>{" "}
     <button type="button" disabled={busy} style={red} onClick={remove}>{busy?"Siliniyor…":"Evet, sil"}</button>
   </dialog>
 </>;
}
