"use client";
import {useRef,useState} from "react";
import {votePreview} from "../lib/votePreview.mjs";
import {voteReturnPath} from "../lib/voteReturn.mjs";
import {useAuth,useClerk} from "@clerk/nextjs";

export default function VoteDialog({id,onSaved}){
  const {isLoaded,isSignedIn,userId}=useAuth();
  const {openSignIn}=useClerk();
  return <VoteButtons key={JSON.stringify([id,userId])} member={userId} id={id} onSaved={onSaved} isLoaded={isLoaded} isSignedIn={isSignedIn} openSignIn={openSignIn}/>;
}
export function VoteButtons({id,onSaved,isLoaded,isSignedIn,openSignIn,simulate,member}){
  const dialog=useRef(null);
  const [direction,setDirection]=useState(1);
  const [points,setPoints]=useState(1);
  const [balance,setBalance]=useState(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  async function requestVote(change){
    if(simulate)return simulate(change);
    const response=await fetch("/api/vote-contribution",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({contribution_id:id,member,...change})
    });
    const data=await response.json();
    if(!response.ok)throw Object.assign(Error(data.error),{refresh:data.refresh});
    return data;
  }
  async function open(sign){
    if(!simulate&&!isSignedIn){
      const back=voteReturnPath(window.location.pathname,id);
      openSignIn(back?{forceRedirectUrl:back,signUpForceRedirectUrl:back}:{});
      return;
    }
    setDirection(sign);
    setMessage("");
    setBalance(null);
    setBusy(true);
    dialog.current.showModal();
    try{
      const data=await requestVote({});
      setBalance(data);
      setPoints(Math.sign(data.previous)===sign?Math.abs(data.previous):1);
    }catch(error){setMessage(error.message)}
    finally{setBusy(false)}
  }
  async function confirm(){
    if(busy || !preview?.allowed)return;
    setBusy(true);
    setMessage("");
    try{
      const result=await requestVote({value:direction*points,expected:balance});
      if(!dialog.current)return;
      dialog.current.close();
      await onSaved(result);
    }catch(error){
      if(error.refresh){
        setBalance(null);
        try{setBalance(await requestVote({}));}
        catch{setMessage("Güncel bakiye alınamadı. Pencereyi kapatıp yeniden deneyin.");return;}
      }
      setMessage(error.message);
    }
    finally{setBusy(false)}
  }
  const preview=balance && votePreview(balance,direction,points);
  const label=direction>0?"Sonraki baskıda olsun":"Sonraki baskıda olmasın";
  const button={border:0,borderRadius:12,padding:"10px 14px",color:"white",cursor:"pointer"};
  return <>
    <button disabled={(!simulate&&!isLoaded)||busy} style={{...button,background:"#155844"}} onClick={()=>open(1)}>Sonraki baskıda olsun</button>
    <button disabled={(!simulate&&!isLoaded)||busy} style={{...button,background:"#892d3e"}} onClick={()=>open(-1)}>Sonraki baskıda olmasın</button>
    <dialog ref={dialog} aria-label={label} style={{border:0,borderRadius:18,padding:24,width:"min(390px,80vw)",color:"#193b37"}}>
      <h3>{simulate?"Deneme · ":""}{label}</h3>
      {balance && <>
        <p>Kalan hak · {balance.positive} olumlu · {balance.negative} olumsuz</p>
        {balance.previous!==0 && <p>Mevcut oyunuz {balance.previous}</p>}
        <label>Puanınız · {points}
          <input style={{width:"100%",accentColor:"#155844"}} type="range" min="1" max="100" value={points}
            disabled={busy} onChange={e=>setPoints(Number(e.target.value))}/>
        </label>
        <p>{balance.factor===4?"Kitap mührünüzle ":""}{points} × {balance.factor} = <strong>{direction>0?"+":"−"}{Math.abs(preview.score)}</strong></p>
        <div aria-live="polite" style={{padding:"0.75rem",marginBottom:"1rem",borderRadius:10,background:preview.allowed?"#edf6ef":"#fff0ec"}}>
          {preview.allowed ? <>
            <strong>Onaydan sonra kalan puan</strong>
            <p>{preview.afterPositive} olumlu · {preview.afterNegative} olumsuz</p>
            {preview.cost<0 ? (-preview.cost)+" puan iade edilecek." : preview.cost+" puan kullanılacak."}
            {preview.refund>0 && <p>Önceki yönde bugün kullandığınız {preview.refund} puan iade edilecek.</p>}
          </> : votePreview(balance,direction,1).allowed
            ? "Günlük hakkınızı aşıyorsunuz. Daha düşük bir puan seçin."
            : "Bu yönde bugün kullanabileceğiniz puan kalmadı."}
        </div>
        <button disabled={busy||!preview.allowed} onClick={confirm}>Oyu onayla</button>{" "}
      </>}
      <button onClick={()=>dialog.current.close()}>Kapat</button>
      <div role="status">{busy?"İşleniyor…":message}</div>
    </dialog>
  </>;
}
