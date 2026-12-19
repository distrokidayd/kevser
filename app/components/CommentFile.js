"use client";
import {useRef,useState} from "react";
import {commentFile,readCommentFile,maxDraftBytes} from "../lib/commentDrafts.mjs";

export default function CommentFile({draft,restore,busy}){
 const input=useRef(null);
 const [pending,setPending]=useState(null);
 const [reading,setReading]=useState(false);
 const [message,tell]=useState("");
 function download(){
   try{
     const link=document.createElement("a");
     link.href=URL.createObjectURL(new Blob([commentFile(draft)],{type:"application/json"}));
     link.download="kevser-katki-"+draft.edition+".json";
     link.click();
     setTimeout(()=>URL.revokeObjectURL(link.href),30000);
     tell("İndirme başlatıldı. Dosya yazınızı ve varsa alıntınızı içerir.");
   }catch(error){tell(error.message)}
 }
 async function read(event){
   const file=event.target.files?.[0];
   event.target.value="";
   if(!file)return;
   setPending(null);tell("");setReading(true);
   try{
     if(file.size>maxDraftBytes)throw Error("En fazla 128 KB büyüklüğünde bir taslak seçin.");
     setPending(readCommentFile(await file.text(),draft.edition));
   }catch(error){tell(error.message)}
   finally{setReading(false)}
 }
 return <section aria-label="Katkı dosyası" style={{marginBlock:14}}>
   <input type="file" hidden ref={input} accept=".json,application/json" onChange={read}/>
   <button type="button" disabled={busy||(!draft.text.trim()&&!draft.passage)} onClick={download}>Taslağı indir</button>{" "}
   <button type="button" disabled={busy||reading} onClick={()=>input.current.click()}>Dosyadan aç</button>
   {pending&&<div style={{marginBlock:12,background:"#fff7df",padding:16,color:"#173e38",borderRadius:10,overflowWrap:"anywhere"}}>
     <strong>{pending.kind} · {pending.passage?.section||"Dosya önizlemesi"}</strong>
     <p dir="auto" style={{whiteSpace:"pre-wrap",maxHeight:200,overflow:"auto"}}>{[pending.passage?.quote,pending.text].filter(Boolean).join("\n\n")}</p>
     {(draft.text||draft.passage)&&<p>Açarsanız düzenleyicideki yazı ve alıntı değişir. Önce mevcut taslağınızı indirebilirsiniz.</p>}
     <button type="button" disabled={busy} onClick={()=>{restore(pending);setPending(null);tell("Dosya açıldı. Yazınız yayımlanmadı.")}}>Düzenleyicide aç</button>{" "}
     <button type="button" onClick={()=>setPending(null)}>Vazgeç</button>
   </div>}
   <div role="status">{reading?"Dosya okunuyor…":message}</div>
 </section>;
}
