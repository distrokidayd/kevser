"use client";
import {useState,useEffect} from "react";

function readText(entry){
 return new Promise((resolve,reject)=>{
   let text="";
   const stream=entry.internalStream("string");
   stream.on("data",part=>{
     if(text.length+part.length>1048576){stream.pause();reject(Error());return}
     text+=part;
   }).on("error",reject).on("end",()=>resolve(text)).resume();
 });
}

export default function SlideText({file}){
 const [deck,setDeck]=useState(null),[page,go]=useState(0),[body,setBody]=useState("");
 useEffect(()=>{
   let live=true;
   go(0);setDeck(null);setBody("");
   async function load(){
     if(file.size>20*1024*1024)throw Error();
     const {default:Zip}=await import("jszip");
     const zip=await Zip.loadAsync(await file.arrayBuffer());
     const entries=zip.file(/^ppt\/slides\/slide[0-9]+\.xml$/).sort((a,b)=>a.name.localeCompare(b.name,"en",{numeric:true}));
     if(!entries.length)throw Error();
     if(live)setDeck({file,entries});
   }
   load().catch(()=>{if(live)setDeck({file,error:true})});
   return ()=>{live=false};
 },[file]);
 useEffect(()=>{
   if(deck?.file!==file||!deck.entries?.[page])return;
   let live=true;
   setBody("");
   readText(deck.entries[page]).then(xml=>{
     if(!live)return;
     if(/<!DOCTYPE/i.test(xml))throw Error();
     const doc=new DOMParser().parseFromString(xml,"application/xml");
     if(doc.querySelector("parsererror"))throw Error();
     const text=Array.from(doc.getElementsByTagNameNS("*","p"),p=>p.textContent.trim()).filter(Boolean);
     setBody(text.join("\n")||"Bu slaytta okunabilir metin yok.");
   }).catch(()=>{if(live)setBody("Bu slaytın metni alınamadı.")});
   return ()=>{live=false};
 },[deck,file,page]);
 if(deck?.file!==file)return <p>Sunum hazırlanıyor…</p>;
 if(deck.error)return <p>Metin önizlemesi açılamadı. En fazla 20 MiB boyutunda bir PPTX deneyin.</p>;
 return <section>
   <strong>Slayt metni · {page+1} / {deck.entries.length}</strong>
   <p dir="auto" style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",maxHeight:360,overflowY:"auto"}}>{body||"Okunuyor…"}</p>
   <button type="button" disabled={!page} onClick={()=>go(page-1)}>← Önceki</button>{" "}
   <button type="button" disabled={page+1>=deck.entries.length} onClick={()=>go(page+1)}>Sonraki →</button>
   <p>Metinler dosya numarasına göre gösterilir. Görseller ve geçişler özgün sunumda korunur.</p>
 </section>
}
