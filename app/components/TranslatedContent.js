"use client";
import {useEffect,useState} from "react";
import {useLanguage} from "../context/LanguageContext";
import {readingPlan,readingActions,verifiedReading,sourceLabel} from "../lib/readingLanguage.mjs";
import {languageNames} from "../lib/classicLabels";

export default function TranslatedContent({contribution}){
  const {readingLanguage:target,trial,allowCreation,loadingLanguage}=useLanguage();
  const {id,content,source_language}=contribution;
  const {source,to,lookup}=readingPlan(contribution,target,languageNames);
  const [result,setResult]=useState(null);
  const [original,setOriginal]=useState(false);
  const [attempt,retry]=useState(0);
  const active=lookup&&!loadingLanguage;
  useEffect(()=>{
    setResult(null);setOriginal(false);
    if(!active)return;
    const controller=new AbortController();
    function finish(text,error=false){
      if(!controller.signal.aborted)setResult({id,target,content,source_language,text,error,attempt});
    }
    async function load(){
      for(const action of readingActions(allowCreation,trial)){
        const response=await fetch("/api/"+action+"-contribution-translation",{
          method:"POST",signal:controller.signal,headers:{"Content-Type":"application/json"},
          body:JSON.stringify({contributionId:id,targetLanguage:target})
        });
        if(!response.ok)return finish(null,true);
        const data=await response.json();
        if(controller.signal.aborted)return;
        if(!data.success)return finish(null,true);
        if(data.translation)return finish(verifiedReading(data.translation,{id,content,source_language},target,languageNames));
      }
      finish(null);
    }
    load().catch(()=>finish(null,true));
    return ()=>controller.abort();
  },[id,content,source_language,active,target,trial,allowCreation,attempt]);
  const current=active&&result?.id===id&&result.target===target&&result.content===content&&result.source_language===source_language&&result.attempt===attempt?result:null;
  const translated=current?.text&&!original;
  const style={color:"#155849",border:0,background:"transparent",textDecoration:"underline",cursor:"pointer",padding:4};
  return <div>
    {active&&<div role="status" style={{color:"#173855",fontSize:14}}>
      {!current?"Çeviri aranıyor. Özgün metni okuyabilirsiniz.":current.error?
        <>Çeviri yüklenemedi. Özgün metin gösteriliyor. <button type="button" style={style} onClick={()=>retry(n=>n+1)}>Tekrar dene</button></>:
        !current.text?"Bu dilde çeviri bulunamadı. Özgün metin gösteriliyor.":original?
        "Özgün metin":sourceLabel(source)+" · "+target}
      {current?.text&&<>　<button type="button" onClick={()=>setOriginal(value=>!value)} style={style}>
        {original?target+" çevirisini göster":"Özgün metni göster"}
      </button></>}
    </div>}
    <p dir="auto" lang={(translated?to:source)||undefined} style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{translated?current.text:content}</p>
  </div>;
}
