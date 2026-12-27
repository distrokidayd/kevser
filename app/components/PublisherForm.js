"use client";
import {useState,useEffect,useRef} from "react";
import {maxVoice,voiceType} from "../lib/voice.mjs";
import PublisherReview from "./PublisherReview";
const box={display:"block",width:"100%",boxSizing:"border-box",padding:10,border:"1px solid #b5c8be",borderRadius:8,font:"inherit",background:"#fff",color:"#173e36"};
const button={background:"#145546",border:0,color:"white",borderRadius:8,padding:12,fontWeight:600};
const fields=[["fullName","Ad soyad",true],["email","E-posta",true],["phone","Telefon"],["website","İnternet sitesi"],["socialLinks","Sosyal medya hesapları"],["experience","Yayıncılık deneyimi"],["reason","Başvuru sebebi",true]];
export default function PublisherForm(props){
 return <Application key={JSON.stringify([props.demo,props.user?.id,props.sessionId,props.demoAgreement])} {...props}/>;
}
function Application({demo=false,user,sessionId,onSent,demoAgreement}){
 const [agreement,setAgreement]=useState(demo?(demoAgreement||"Bu örnek metni yalnızca başvuru adımlarını denemek için okuyorum. Bu işlem bir sözleşme oluşturmaz."):null);
 const [message,tell]=useState(""),[url,play]=useState(""),[busy,wait]=useState(false),[ready,allow]=useState(false),[done,finish]=useState(false);
 const [stale,markStale]=useState(false),[replaced,markReplaced]=useState(false);
 const [revision,refresh]=useState(0);
 const [loading,checking]=useState(!demo);
 const [problem,explain]=useState("");
 const version=useRef(0),sending=useRef(null);
 useEffect(()=>{
   if(demo)return;
   const c=new AbortController();
   checking(true);explain("");
   fetch("/api/get-agreement",{signal:c.signal,cache:"no-store"}).then(async r=>{
     if(!r.ok)throw Error();
     const d=await r.json();
     if(c.signal.aborted)return;
     if(!d.success)throw Error();
     if(!d.enabled||typeof d.agreementText!=="string"||!d.agreementText.trim()){
       explain("Yayıncı başvuruları şu anda kapalı.");return;
     }
     setAgreement(d.agreementText);markStale(false);
   }).catch(()=>{if(!c.signal.aborted)explain("Sözleşme yüklenemedi.")})
     .finally(()=>{if(!c.signal.aborted)checking(false)});
   return ()=>c.abort();
 },[demo,revision]);
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url]);
 useEffect(()=>()=>{version.current++;sending.current?.abort()},[]);
 async function choose(file){
   const n=++version.current;
   allow(false);play("");tell("");
   if(!file)return;
   try{
     if(!file.size||file.size>maxVoice||!voiceType(new Uint8Array(await file.arrayBuffer()),file.type))throw Error();
     if(n===version.current)play(URL.createObjectURL(file));
   }catch{if(n===version.current)tell("En fazla 3 MB boyutunda, geçerli bir ses kaydı seçin.")}
 }
 async function submit(e){
   e.preventDefault();
   if(stale||loading||!url||!ready||busy||sending.current||!agreement)return;
   if(demo){
     const values=new FormData(e.currentTarget);
     finish({name:values.get("fullName"),reason:values.get("reason"),agreement,url,acceptedAt:new Date().toISOString()});
     return;
   }
   if(!user?.id||!sessionId){tell("Oturum değişti. Sayfayı yenileyin.");return}
   const body=new FormData(e.currentTarget);
   // Multipart text fields normalize line endings. Preserve the exact accepted text.
   body.set("agreementJson",JSON.stringify(agreement));
   const controller=new AbortController();
   sending.current=controller;
   wait(true);tell("");
   try{
     const r=await fetch("/api/publisher/apply",{method:"POST",signal:controller.signal,headers:{"x-kevser-member":user.id,"x-kevser-session":sessionId},body});
     const result=await r.json();
     if(controller.signal.aborted)return;
     if(r.status===409&&result.code==="AGREEMENT_CHANGED"){
       version.current++;allow(false);play("");markStale(true);markReplaced(true);
       refresh(n=>n+1);
       return;
     }
     if(!r.ok||!result.success){tell(result.error||"Başvuru kaydedilemedi.");return}
     onSent();
   }catch{tell("Bağlantı kesildi. Tekrar göndermeden önce başvuru durumunu kontrol edin.")}
   finally{sending.current=null;wait(false)}
 }
 if(done)return <section style={{overflowWrap:"anywhere"}}>
 {done.action?<div role="status"><h2>Üyeye gösterilecek örnek mesaj</h2>
 <p>{done.action==="approve"?"Yayıncı başvurunuz onaylandı. Profilinizden stüdyoya girebilirsiniz.":"Yayıncı başvurunuz reddedildi."} {done.note}</p>
 {done.action==="approve"&&<a href="/tr/studyo-onizleme">Örnek stüdyoya geç →</a>}</div>:
 <><h2>Yönetici görünümü</h2><p>Bu bir denemedir. Başvuru gönderilmedi.</p><strong>{done.name}</strong><p>{done.reason}</p>
 <PublisherReview name={done.name} demo={done} onDecision={(action,note)=>{finish({action,note});play("")}}/></>}
 <p><button onClick={()=>{play("");allow(false);finish(false)}}>Yeniden dene</button></p></section>;
 const retry=<div role="status">{loading?"Sözleşme kontrol ediliyor…":problem}
   {!loading&&<button type="button" onClick={()=>refresh(n=>n+1)}>Yeniden kontrol et</button>}
 </div>;
 if(!agreement)return retry;
 const defaults=demo?{fullName:"Deniz Örnek",email:"deniz@example.org",reason:"Klasik eserlerin farklı çevirilerini karşılaştıran bir baskı hazırlamak istiyorum."}:{fullName:user?.fullName||"",email:user?.primaryEmailAddress?.emailAddress||""};
 return <form onSubmit={submit} method="post" style={{display:"grid",gap:12}}>
 <h3>1 · Yayıncı bilgileri</h3>
 {fields.map(([key,label,required],i)=>{
 const Input=i>=4?"textarea":"input";
 return <label key={key}>{label}{required?" *":" (isteğe bağlı)"}<Input name={key} type={key==="email"?"email":undefined} style={box} defaultValue={defaults[key]||""} maxLength={3000} required={!!required} disabled={busy}/></label>})}
 <h3>2 · {demo?"Örnek metin":"Yayıncı sözleşmesi"} · Türkçe</h3>
 {stale?<><p role="alert">Sözleşme değişti. Başvuru bilgileriniz bu formda korundu. Önceki onay ve ses dosyası kaldırıldı.</p>{retry}</>:<>
 {replaced&&<p role="alert">Başvuru bilgileriniz korundu. Güncel sözleşmeyi inceleyip yeniden onaylayın ve yeni bir ses kaydı seçin.</p>}
 <div style={{...box,maxHeight:240,overflowY:"auto",whiteSpace:"pre-wrap"}} tabIndex={0}>{agreement}</div>
 <label><input type="checkbox" required name="accepted" value="yes" disabled={busy}/> {demo?"Örnek metni okudum.":"Sözleşmeyi okudum ve kabul ediyorum."}</label>
 <h3>3 · Sesli kabul</h3>
 <label>{demo?"Denemek için kişisel bilgi içermeyen kısa bir ses seçin.":"Sözleşmeyi sesli okuyup kabul ettiğinizi belirttiğiniz kaydı seçin. Kayıt başvurunuzla birlikte saklanır."}
 <br/>MP3, M4A, WAV, OGG veya WebM · En fazla 3 MB
 <input type="file" name="voice" accept=".mp3,.m4a,.wav,.ogg,.webm" style={box} required disabled={busy} onChange={e=>choose(e.target.files?.[0])}/></label>
 {url&&<audio key={url} controls preload="metadata" style={{width:"100%"}} src={url} onLoadedMetadata={()=>allow(true)} onError={()=>{allow(false);tell("Kayıt oynatılamıyor. Farklı bir dosya seçin.")}}/>}
 </>}
 {message&&<p role="alert">{message}</p>}
 <button style={{...button,opacity:ready?1:.55}} type="submit" disabled={stale||loading||!url||!ready||busy}>{demo?"Başvuruyu simüle et":busy?"Gönderiliyor…":"Başvuruyu gönder"}</button></form>
}
