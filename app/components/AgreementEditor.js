"use client";
import {useEffect,useState} from "react";
import PublisherForm from "./PublisherForm";

const action={padding:"10px 14px",border:"1px solid #b5c8be",borderRadius:8,background:"#fff",color:"#17473c",cursor:"pointer"};
const primary={...action,color:"white",background:"#155647"};

export default function AgreementEditor({demo=false,member,sessionId}){
 const [original,load]=useState(demo?"":null),[text,edit]=useState("");
 const [enabled,enable]=useState(false),[message,tell]=useState("");
 const [preview,show]=useState(false),[busy,wait]=useState(false);
 const draft=text.trim();
 const valid=draft.length>0&&text.length<=60000;
 useEffect(()=>{
   if(demo||!member||!sessionId)return;
   const abort=new AbortController();
   fetch("/api/admin/update-agreement",{cache:"no-store",headers:{"x-kevser-session":sessionId,"x-kevser-member":member},signal:abort.signal}).then(async res=>{
     if(!res.ok)throw Error();
     const data=await res.json();
     if(abort.signal.aborted)return;
     load(data.agreementText);edit(data.agreementText);enable(data.enabled);
   }).catch(()=>{if(!abort.signal.aborted)tell("Sözleşme alınamadı. Sayfayı yenileyin.")});
   return ()=>abort.abort();
 },[demo,member,sessionId]);
 function download(){
   const a=document.createElement("a");
   const url=URL.createObjectURL(new Blob([draft],{type:"text/plain;charset=utf-8"}));
   a.href=url;a.download="Kevser-yayinci-sozlesmesi-taslak.txt";a.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 async function save(){
   if(!member||demo||busy||!enabled||!valid||!preview||draft===original)return;
   if(!confirm("Yeni başvurularda bu metin kullanılacak. Önceki başvuruların kabul metni korunacak. Değişiklik kaydedilsin mi?"))return;
   wait(true);tell("");
   try{
     const response=await fetch("/api/admin/update-agreement",{method:"POST",headers:{"x-kevser-session":sessionId,"x-kevser-member":member,"Content-Type":"application/json"},
       body:JSON.stringify({agreementText:draft,previous:original})});
     const data=await response.json();
     if(!response.ok||!data.success){tell(data.error||"Değişiklik kaydedilemedi.");return}
     load(data.agreementText);edit(data.agreementText);show(false);tell("Yeni başvurular için sözleşme güncellendi.");
   }catch{tell("Kayıt doğrulanamadı. Taslağınızı indirip sayfayı yenileyin.")}
   finally{wait(false)}
 }
 if(original===null)return <p role="status">{message||"Sözleşme alınıyor…"}</p>;
 return <section style={{maxWidth:740,marginBlock:18,lineHeight:1.55,overflowWrap:"anywhere"}}>
  <p>{demo?"Yazdığınız metin ve seçtiğiniz örnek ses yalnızca bu sayfada kullanılır. Sayfayı kapatmadan önce taslağı indirebilirsiniz.":enabled?"Kaydetmeden önce başvuru görünümünü kontrol edin.":"Kayıt kapalı. Taslağı inceleyebilir ve indirebilirsiniz."}</p>
  {!preview&&<label>Yayıncı sözleşmesi · Türkçe
   <textarea value={text} placeholder="Taslak metninizi buraya yazın veya yapıştırın." rows={12}
    style={{boxSizing:"border-box",display:"block",width:"100%",font:"17px/1.6 Georgia,serif",color:"#183d34",background:"#fffdf6",padding:16,borderRadius:10,border:"1px solid #ccbfa7",resize:"vertical"}}
    onChange={e=>{edit(e.target.value);tell("")}}/>
   <small>{text.length.toLocaleString("tr-TR")} / 60.000 karakter</small></label>}
  {text.length>60000&&<p role="alert">Önizlemek için metni 60.000 karaktere indirin.</p>}
  <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBlock:14}}>
   <button disabled={!valid||busy} style={{...primary,opacity:valid?1:.55}} onClick={()=>{show(!preview);tell("")}}>{preview?"Metne dön":"Başvuru formunda dene"}</button>
   <button style={action} disabled={!draft} onClick={download}>Taslağı indir</button>
   {enabled&&preview&&!demo&&<button style={action} disabled={busy||original===draft} onClick={save}>Yeni başvurular için kaydet</button>}
  </div>
  <p role="status">{message}</p>
  {preview&&<><hr/><h2>Örnek başvuru</h2><p>Denemede yalnızca örnek bilgiler kullanın. Gerçek başvuru oluşturulmaz.</p><PublisherForm demo demoAgreement={draft}/></>}
 </section>
}
