"use client";
import {useEffect,useRef,useState} from "react";
import {watchSeal} from "../lib/watchSeal.mjs";

export default function SealReturn({member,sessionId,slug,url,required,busy,setRequired,setMessage}){
  const [status,setStatus]=useState("");
  const watcher=useRef(null);
  useEffect(()=>{
    setStatus("");
    if(!required||!member||!sessionId||!slug||busy)return;
    const subscription=watchSeal({events:window,request:fetch,member,sessionId,slug,report(value){
      if(value==="verified"){
        setRequired(false);
        setMessage("Bu eserin mührü doğrulandı. Paylaşmak için gönderimi ayrıca onaylayın.");
      }else setStatus(value);
    }});
    watcher.current=subscription;
    return ()=>{subscription.stop();watcher.current=null};
  },[member,sessionId,slug,required,busy,setRequired,setMessage]);
  return <div>
    <a href={url} target="_blank" rel="noopener noreferrer" onClick={()=>setRequired(true)}>Yeni sekmede mühür ekle ↗</a>
    {required&&<><p role="status">{status==="checking"?"Mühür kontrol ediliyor…":
      status==="error"?"Mühür kontrol edilemedi. Oturumunuzu ve bağlantınızı kontrol edin.":
      status==="missing"?"Bu eser için doğrulanmış mühür bulunamadı. Taslağınız bu sekmede duruyor.":
      "Taslağınız burada kalır. Bu sekmeye döndüğünüzde mühür kontrol edilir."}</p>
      <button type="button" disabled={busy||!member||!sessionId||status==="checking"} onClick={()=>watcher.current?.check()}>Mührü yeniden kontrol et</button></>}
  </div>;
}
