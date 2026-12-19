"use client";
import {useState,useRef} from "react";

export default function DiscussionReply({contributionId,onSaved,rootId,allowed=true}){
  const dialog=useRef(null);
  const requestId=useRef(null);
  const [text,setText]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function submit(event){
    event.preventDefault();
    if(!allowed||busy || !text.trim())return;
    setBusy(true);
    setError("");
    try{
      requestId.current??=crypto.randomUUID();
      const response=await fetch("/api/reply-discussion",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({contribution_id:contributionId,root_reply_id:rootId,content:text,request_id:requestId.current})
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
    <button style={{background:"#244f96",color:"white",padding:"10px 14px",borderRadius:12,border:0,cursor:"pointer"}} onClick={()=>dialog.current.showModal()}>Yanıtla</button>
    <dialog ref={dialog} aria-label={rootId?"Yanıta yanıt":"Yoruma yanıt"} style={{border:0,borderRadius:18,width:"min(420px,80vw)",padding:24}}>
      {!allowed?<><p role="alert">Bu dizide yalnızca ilk yorum sahibi ve ilk yanıt sahibi yanıt verebilir.</p>
        <button onClick={()=>dialog.current.close()}>Kapat</button></>:<form onSubmit={submit}>
        <h3>{rootId?"Yanıta yanıt":"Yanıt"}</h3>
        <p>İlgili bölüm · {rootId?"İlgili yanıt":"Yoruma yanıt"}</p>
        <textarea aria-label="Yanıtınız" rows={7} style={{width:"100%"}} value={text} disabled={busy}
          onChange={event=>{setText(event.target.value);requestId.current=null;setError("")}}/>
        <p role="status">{error}</p>
        <button type="submit" disabled={busy||!text.trim()}>{busy?"Gönderiliyor…":"Yanıtı gönder"}</button>{" "}
        <button type="button" onClick={()=>dialog.current.close()}>Kapat</button>
      </form>}
    </dialog>
  </>;
}
