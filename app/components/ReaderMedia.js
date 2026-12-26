"use client";
import {useEffect,useRef,useState} from "react";
import {readerHeaders} from "../lib/readerReplies.mjs";
import {languageNames} from "../lib/classicLabels";

export default function ReaderMedia({entry,slug,edition,reportId,reviewer,reviewSession,compact=false}){
  const root=useRef(null);
  const [file,setFile]=useState(null);
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    const control=new AbortController();
    const box=root.current;
    setFile(null);
    async function load(){
      try{
        if(reportId&&(!reviewer||!reviewSession))throw Error();
        const query=new URLSearchParams(reportId?{report:reportId}:{id:entry.id,book:slug});
        if(!reportId&&edition)query.set("edition",edition);
        const response=await fetch("/api/contribution-media?"+query,{signal:control.signal,cache:"no-store",headers:reportId?readerHeaders(reviewer,reviewSession):{}});
        if(!response.ok)throw Error();
        const value=await response.json();
        if(value.kind!==entry.type||!value.url)throw Error();
        if(!control.signal.aborted)setFile(value);
      }catch{if(!control.signal.aborted)setFile(false)}
    }
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){observer.disconnect();load()}
    });
    observer.observe(box);
    const panels=[];
    for(let p=box.closest("details");p;p=p.parentElement?.closest("details"))panels.push(p);
    function pause(event){if(!event.currentTarget.open)box.querySelector("audio,video")?.pause()}
    panels.forEach(p=>p.addEventListener("toggle",pause));
    return ()=>{control.abort();observer.disconnect();panels.forEach(p=>p.removeEventListener("toggle",pause))};
  },[attempt,slug,edition,entry.id,entry.type,reportId,reviewer,reviewSession]);
  const props={src:file?.url,onError:()=>setFile(false),style:{maxWidth:"100%",width:"100%",maxHeight:"60vh"}};
  return <div ref={root} style={{marginBlock:12,minHeight:32,minWidth:0,maxWidth:"100%"}}>
    {file===null?<small>Medya yükleniyor…</small>:file===false?
      <div role="status">Medya açılamadı. <button type="button" onClick={()=>retry(n=>n+1)}>Yeniden yükle</button></div>:<>
      {file.language&&<small>İlgili baskı · {languageNames[file.language]||file.language}</small>}
      {file.kind==="image"?<img {...props} style={{...props.style,objectFit:"contain"}} alt={file.description||"Katkı görseli"}/>:
        file.kind==="video"?<video {...props} controls playsInline preload="metadata"/>:<audio {...props} controls preload="metadata"/>}
      {!compact&&file.kind!=="image"&&file.description&&<details><summary>Yazılı döküm</summary>
        <p dir="auto" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{file.description}</p></details>}
    </>}
  </div>;
}
