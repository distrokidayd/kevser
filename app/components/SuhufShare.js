"use client";
import {useState} from "react";
export default function SuhufShare({handle,item,title}){
 const [notice,tell]=useState("");
 async function share(copy){
   const url=new URL("/@"+handle,window.location.origin);
   if(item)url.hash=item.section+"-"+item.key;
   try{
     if(!copy&&navigator.share){await navigator.share({title,url:url.href});tell("");return}
     await navigator.clipboard.writeText(url.href);
     tell("Bağlantı kopyalandı.");
   }catch(err){if(err.name!=="AbortError")tell(url.href)}
 }
 return <div style={{marginBlock:12}}>
   <button onClick={()=>share(false)}>Paylaş ↗</button>{" "}
   <button onClick={()=>share(true)}>Bağlantıyı kopyala</button>
   <small role="status"> {notice}</small>
 </div>
}
