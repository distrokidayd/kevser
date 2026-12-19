"use client";
import {useEffect,useState} from "react";

export default function ProfileScore(){
  const [result,setResult]=useState(null);
  const [revision,refresh]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    setResult(null);
    fetch("/api/profile-score",{signal:controller.signal,cache:"no-store"})
      .then(async response=>{
        const data=response.ok?await response.json():{offline:response.status===403};
        if(!controller.signal.aborted)setResult(data);
      }).catch(()=>{if(!controller.signal.aborted)setResult({})});
    return ()=>controller.abort();
  },[revision]);
  return <section aria-label="Profil puanı" style={{padding:16,background:"#103949",color:"#fff9ec",borderRadius:16,marginBottom:20,fontSize:14,lineHeight:1.5}}>
    <strong style={{color:"#ffcf80"}}>Profil puanı</strong>
    <div role="status">
      {!result?"Hesaplanıyor…":result.offline?"Bu önizlemede profil puanı bağlı değil.":result.score==null?"Puan yüklenemedi.":<>
        <div style={{fontSize:28,fontWeight:700}}>{result.score.toLocaleString("tr-TR")}</div>
        <progress aria-label="Etkinlik açma hedefine ilerleme" value={Math.max(0,Math.min(result.goal,result.score))} max={result.goal} style={{width:"100%",accentColor:"#48d6be"}}/>
        {result.remaining ? "Etkinlik açmak için "+result.remaining+" puan daha gerekiyor." : "Etkinlik açmak için gereken puana ulaştın."}
      </>}
    </div>
    <details style={{marginTop:8}}>
      <summary style={{cursor:"pointer"}}>Puan nasıl hesaplanır?</summary>
      Katkılarına ve yanıtlarına verilen net puanlar toplanır. Mühürlü oylar ana katkıda dört kat, yanıtlarda tek kat sayılır. Günlük oy hakkın ayrıdır. Etkinlik açmak için 400 puan gerekir. Sıfır puanla da etkinliklere yanıt verebilirsin.
    </details>
    {result&&!result.offline&&<button type="button" style={{background:"none",color:"#a5eee4",border:0,padding:"8px 0 0",cursor:"pointer"}} onClick={()=>refresh(n=>n+1)}>Puanı yenile</button>}
  </section>
}
