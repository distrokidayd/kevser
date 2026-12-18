"use client";
import {useState,useEffect,useRef} from "react";
import {languageNames} from "../lib/classicLabels";
export default function ContributionDesk({editionKey,editions,title,languageLabel}){
 const frame=useRef(null),[height,resize]=useState(1030);
 const params=new URLSearchParams({book:title+" · "+(languageLabel||editionKey)});
 for(const item of editions||[])if(String(item.id)!==String(editionKey)){
   params.append("edition",(languageNames[item.language]||item.language)+" · "+item.id);
 }
 useEffect(()=>{
   function listen(e){
     if(e.origin===location.origin&&e.source===frame.current?.contentWindow&&e.data?.type==="kevser-height"&&Number.isFinite(e.data.height))resize(Math.max(520,Math.min(4000,e.data.height+12)));
   }
   window.addEventListener("message",listen);
   return ()=>window.removeEventListener("message",listen);
 },[]);
 return <iframe title="Katkı taslağı" ref={frame} loading="lazy" allow="camera 'self'; microphone 'self'" src={"/kevser/katki.html?"+params} style={{border:0,width:"100%",height,marginBlock:24}}/>;
}