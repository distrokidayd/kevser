"use client";
import {useEffect,useState,useRef} from "react";
import {useLanguage} from "../context/LanguageContext";
import {cardLookupQueue,readingPlan,readingActions,verifiedReading,sourceLabel} from "../lib/readingLanguage.mjs";
import {languageNames} from "../lib/classicLabels";

const queueCard=cardLookupQueue();

export default function TranslatedContent({contribution,renderCard,listed=false}){
  const {readingLanguage:target,trial,allowCreation,loadingLanguage}=useLanguage();
  const {id,content,source_language}=contribution;
  const {source,to,lookup}=readingPlan(contribution,target,languageNames);
  const [result,setResult]=useState(null);
  const [original,setOriginal]=useState(false);
  const [attempt,retry]=useState(0);
  const compact=!!renderCard;
  const deferred=compact||listed;
  const marker=useRef(null);
  const [seen,setSeen]=useState(false);
  useEffect(()=>{
    if(!deferred||seen||!lookup)return;
    if(typeof IntersectionObserver==="undefined"){setSeen(true);return}
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){setSeen(true);observer.disconnect()}
    },{rootMargin:"100px"});
    observer.observe(marker.current);
    return ()=>observer.disconnect();
  },[deferred,seen,lookup]);
  const active=lookup&&!loadingLanguage&&(!deferred||seen);
  useEffect(()=>{
    setResult(null);setOriginal(false);
    if(!active)return;
    const controller=new AbortController();
    function finish(text,error=false){
      if(!controller.signal.aborted)setResult({id,target,content,source_language,text,error,attempt});
    }
    async function load(){
      for(const action of readingActions(allowCreation,trial||deferred)){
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
    async function loadCard(){
      const timer=setTimeout(()=>{finish(null,true);controller.abort()},12000);
      try{await load()}finally{clearTimeout(timer)}
    }
    (deferred?queueCard(controller.signal,loadCard):load()).catch(()=>finish(null,true));
    return ()=>controller.abort();
  },[id,content,source_language,active,target,trial,allowCreation,attempt,deferred]);
  const current=active&&result?.id===id&&result.target===target&&result.content===content&&result.source_language===source_language&&result.attempt===attempt?result:null;
  const translated=current?.text&&!original;
  if(compact)return <div ref={marker}>
    {translated&&<small style={{color:"#155849"}}>{sourceLabel(source)} · {target}</small>}
    {renderCard(translated?current.text:null)}
  </div>;
  const style={color:"#155849",border:0,background:"transparent",textDecoration:"underline",cursor:"pointer",padding:4};
  return <div ref={marker}>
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
