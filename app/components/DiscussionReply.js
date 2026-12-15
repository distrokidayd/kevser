"use client";
import {useState,useRef} from "react";

export default function DiscussionReply({contributionId,onSaved}){
  const dialog=useRef(null);
  const requestId=useRef(null);
  const [text,setText]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function submit(event){
    event.preventDefault();
    if(busy || !text.trim())return;
    setBusy(true);
    setError("");
    try{
      requestId.current??=crypto.randomUUID();
      const response=await fetch("/api/reply-discussion",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({contribution_id:contributionId,content:text,request_id:requestId.current})
      });
      const result=await response.json();
      if(!result.ok){setError(result.error);return}
      setText("");
      requestId.current=null;
      try{
        await onSaved(result.thread_id);
        dialog.current?.close();
      }catch{setError("Yanıt kaydedildi. Görmek için sayfayı yenileyin.")}
    }catch{setError("Gönderim doğrulanamadı. Tekrar deneyin.")}
    finally{setBusy(false)}
  }
  return <>
    <button style={{background:"#14604c",color:"white",padding:"10px 14px",borderRadius:12,border:0,cursor:"pointer"}} onClick={()=>dialog.current.showModal()}>Yanıt yaz</button>
    <dialog ref={dialog} aria-label="Tartışmaya yanıt yaz" style={{border:0,borderRadius:18,width:"min(420px,80vw)",padding:24}}>
      <form onSubmit={submit}>
        <h3>Tartışmaya yanıt yaz</h3>
        <p>Bu kitaba ait mührünüzle tartışmaya katılabilirsiniz.</p>
        <textarea aria-label="Yanıtınız" rows={7} maxLength={5000} style={{width:"100%"}} value={text} disabled={busy}
          onChange={event=>{setText(event.target.value);requestId.current=null;setError("")}}/>
        <p role="status">{error}</p>
        <button type="submit" disabled={busy||!text.trim()}>{busy?"Gönderiliyor…":"Yanıtı gönder"}</button>{" "}
        <button type="button" onClick={()=>dialog.current.close()}>Kapat</button>
      </form>
    </dialog>
  </>;
}
