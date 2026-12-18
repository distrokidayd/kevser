"use client";
import {useEffect,useState} from "react";
import {useLanguage} from "../context/LanguageContext";
import {readingTranslation} from "../lib/languagePreferences.mjs";

export default function TranslatedContent({contribution}){
  const {siteLanguage,trial,loadingLanguage}=useLanguage();
  const {id,content,source_language:source}=contribution;
  const [row,setRow]=useState(null);
  const [original,setOriginal]=useState(false);
  useEffect(()=>{
    setRow(null);setOriginal(false);
    if(loadingLanguage||!siteLanguage||source===siteLanguage)return;
    const controller=new AbortController();
    async function load(){
      const routes=trial?["get"]:["get","create"];
      for(const action of routes){
        const response=await fetch("/api/"+action+"-contribution-translation",{
          method:"POST",signal:controller.signal,headers:{"Content-Type":"application/json"},
          body:JSON.stringify({contributionId:id,targetLanguage:siteLanguage})
        });
        if(!response.ok)return;
        const data=await response.json();
        if(controller.signal.aborted||!data.success)return;
        if(data.translation){setRow(data.translation);return}
      }
    }
    load().catch(()=>{if(!controller.signal.aborted)setRow(null)});
    return ()=>controller.abort();
  },[id,source,siteLanguage,trial,loadingLanguage]);
  const translation=!loadingLanguage&&source!==siteLanguage&&readingTranslation(row,id,siteLanguage);
  return <div>
    {translation&&!original&&source&&<small>Çevrildi · Kaynak dil · {source}</small>}
    <p dir="auto" style={{whiteSpace:"pre-wrap"}}>{original||!translation?content:translation}</p>
    {translation&&<button type="button" onClick={()=>setOriginal(value=>!value)}
      style={{color:"#155849",border:0,background:"transparent",textDecoration:"underline",cursor:"pointer",padding:4}}>
      {original?siteLanguage+" çevirisini göster":"Özgün metni göster"}
    </button>}
  </div>;
}
