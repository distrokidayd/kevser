"use client";
import {useState} from "react";
import PublisherDecision from "./PublisherDecision";

export default function PublisherReview({id,name,demo,onDecision,member,sessionId}){
 const [record,set]=useState(demo||null),[loading,wait]=useState(false),[error,tell]=useState("");
 const [heard,listen]=useState(false),[checked,check]=useState(false),[failed,fail]=useState(false);
 async function open(){
   if(!member||!sessionId||demo)return;
   wait(true);tell("");
   try{
     const response=await fetch("/api/admin/publisher-acceptance?id="+encodeURIComponent(id),{cache:"no-store",headers:{"x-kevser-session":sessionId,"x-kevser-member":member}});
     const body=await response.json();
     if(!response.ok){tell(body.error||"Kayıt alınamadı.");return}
     set(body);
   }catch{tell("Kayıt alınamadı. Tekrar deneyin.")}
   finally{wait(false)}
 }
 if(!record)return <div><button disabled={loading} onClick={open}>{loading?"Kayıt alınıyor…":"Sözleşmeyi ve sesli kabulü incele"}</button>
 {error&&<p role="alert">{error}</p>}</div>;
 return <section style={{background:"#fcf8ef",color:"#203d35",padding:18,borderRadius:12,overflowWrap:"anywhere"}}>
   <strong>{demo?"Örnek sözleşme":"Başvuru sırasında kabul edilen sözleşme"}</strong>
   <p>{new Date(record.acceptedAt).toLocaleString("tr-TR")}</p>
   <div tabIndex={0} style={{whiteSpace:"pre-wrap",maxHeight:240,overflowY:"auto",padding:12,background:"white",borderLeft:"3px solid #b79956"}}>{record.agreement}</div>
   <h4>Sesli kabul</h4>
   <audio controls preload="metadata" style={{width:"100%"}} src={record.url} onPlaying={()=>listen(true)} onError={()=>fail(true)}/>
   {failed?<p role="alert">Kayıt oynatılamadı. Karar verilemez.</p>:<>
    <label style={{display:"block",marginTop:12}}><input type="checkbox" disabled={!heard} checked={checked} onChange={e=>check(e.target.checked)}/> Metni inceledim ve kaydı dinledim.</label>
    {checked&&heard&&<PublisherDecision name={name} onDecision={onDecision}/>}</>}
   {!demo&&<button style={{marginTop:16}} onClick={()=>{set(null);listen(false);check(false);fail(false)}}>İncelemeyi kapat</button>}
 </section>
}
