"use client";
import {useState,useEffect,useRef} from "react";
import {useAuth} from "@clerk/nextjs";
import {saveWritten,readWritten,writtenList} from "../lib/writtenDrafts.mjs";
import {languageNames} from "../lib/classicLabels";
export default function ContributionDesk({editionKey,editions,title,languageLabel}){
 const {userId,isLoaded}=useAuth();
 const frame=useRef(null),[height,resize]=useState(1030);
 const params=new URLSearchParams({book:title+" · "+(languageLabel||editionKey)});
 for(const item of editions||[])if(String(item.id)!==String(editionKey)){
   params.append("editionId",String(item.id));
   params.append("edition",(languageNames[item.language]||item.language)+" · "+item.id);
 }
 const query=params.toString();
 useEffect(()=>{
   const allowed=new URLSearchParams(query).getAll("editionId");
   function respond(result){
     frame.current?.contentWindow?.postMessage({type:"written-result",...result},location.origin);
   }
   function handle({action,draft,version}){
     if(!isLoaded||!userId)return;
     try{
       if(action==="read"){
         const row=readWritten(localStorage,userId,editionKey,version,allowed);
         respond({draft:row,message:row?"Kayıtlı sürüm açıldı.":"Taslak bulunamadı."});
       }else if(action==="list"||action==="save"){
         const saved=action==="save"?saveWritten(localStorage,userId,editionKey,draft,allowed):null;
         respond({list:writtenList(localStorage,userId,editionKey),version:saved,message:saved?"Yeni sürüm bu tarayıcıya kaydedildi.":""});
       }
     }catch{
       respond({message:"Taslağa erişilemedi. Yazını kaybetmemek için Metni indir seçeneğini kullan."});
     }
   }
   function listen(e){
     if(e.origin!==location.origin||e.source!==frame.current?.contentWindow)return;
     if(e.data?.type==="written-draft")handle(e.data);
     if(e.origin===location.origin&&e.source===frame.current?.contentWindow&&e.data?.type==="kevser-height"&&Number.isFinite(e.data.height))resize(Math.max(520,Math.min(4000,e.data.height+12)));
   }
   window.addEventListener("message",listen);
   handle({action:"list"});
   return ()=>window.removeEventListener("message",listen);
 },[isLoaded,userId,editionKey,query]);
 return <iframe title="Katkı taslağı" ref={frame} loading="lazy" allow="camera 'self'; microphone 'self'" src={"/kevser/katki.html?"+query} style={{border:0,width:"100%",height,marginBlock:24}}/>;
}
