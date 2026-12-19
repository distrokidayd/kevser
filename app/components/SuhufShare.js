"use client";
import {useState} from "react";
import {suhufShareLinks} from "../lib/suhufPosts.mjs";
export default function SuhufShare({handle,item,title}){
 const [notice,tell]=useState("");
 const [options,show]=useState(null);
 async function share(copy){
   const links=suhufShareLinks(window.location.origin,handle,item);
   tell("");
   if(copy){
     try{
       await navigator.clipboard.writeText(links.url);
       tell("Bağlantı kopyalandı.");
     }catch{tell(links.url)}
     return;
   }
   if(options){show(null);return}
   if(navigator.share){
     try{await navigator.share({title,url:links.url});return}
     catch(err){if(err.name==="AbortError")return}
   }
   show(links.targets);
 }
 return <div style={{marginBlock:12,overflowWrap:"anywhere"}}>
   <button type="button" aria-expanded={!!options} onClick={()=>share(false)}>{options?"Seçenekleri kapat":"Paylaş ↗"}</button>{" "}
   <button type="button" onClick={()=>share(true)}>Bağlantıyı kopyala</button>
   <small role="status"> {notice}</small>
   {options&&<div role="group" aria-label="Paylaşım seçenekleri">
     <p>Bağlantıyı nerede paylaşmak istersin? Gönderimi açılan pencerede onaylayabilirsin.</p>
     <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
       {options.map(({label,href})=><a key={label} href={href} target="_blank" rel="noopener noreferrer"
         style={{padding:"6px 12px",border:"1px solid var(--line)",borderRadius:22}}>{label} ↗</a>)}
     </div>
   </div>}
 </div>
}
