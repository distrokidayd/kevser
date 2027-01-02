"use client";
import {readerHeaders} from "../lib/readerReplies.mjs";
import {useRef,useState} from "react";
import {dailyVoteUsage,submitVoteOnce,votePreview,voteLimit,readPoints,voteContext} from "../lib/votePreview.mjs";
import {voteReturnPath} from "../lib/voteReturn.mjs";
import {validAnchor} from "../lib/readerLinks.mjs";
import {useAuth,useClerk} from "@clerk/nextjs";

function signInFromReader(trigger,openSignIn,id,edition,expanded,root){
  const path=voteReturnPath(window.location.pathname,id,edition);
  const back=expanded?path?.replace("#oy-",(validAnchor(root)?"&yanit="+root:"")+"#okur-katkisi-"):path;
  // Close the native modal before Clerk mounts its body-level portal.
  trigger?.closest?.("dialog[open]")?.close();
  openSignIn(back?{forceRedirectUrl:back,signUpForceRedirectUrl:back}:{});
}

export function GuestReaderAction({id,edition,root,vote=false}){
  const {openSignIn}=useClerk();
  return <button type="button" style={{background:vote?"#963453":"#254e98"}}
    onClick={e=>signInFromReader(e.currentTarget,openSignIn,id,edition,true,root)}>{vote?"Oyla":"Yanıtla"}</button>;
}

export default function VoteDialog({id,edition,onSaved,reply=false,title,total,compact=false}){
  const {isLoaded,isSignedIn,userId,sessionId}=useAuth();
  const {openSignIn}=useClerk();
  return <VoteButtons edition={edition} title={title} total={total} compact={compact} reply={reply} key={JSON.stringify([id,userId,sessionId,edition,reply])} member={userId} sessionId={sessionId} id={id} onSaved={onSaved} isLoaded={isLoaded} isSignedIn={isSignedIn} openSignIn={openSignIn}/>;
}
export function VoteButtons({id,edition,onSaved,isLoaded,isSignedIn,openSignIn,simulate,member,sessionId,reply=false,title,total,compact=false}){
  const dialog=useRef(null);
  const [direction,setDirection]=useState(1);
  const [input,setPoints]=useState("1");
  const points=readPoints(input);
  const [balance,setBalance]=useState(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  async function requestVote(change){
    if(simulate)return simulate(change);
    let response,data;
    try{
      response=await fetch(reply?"/api/vote-reply":"/api/vote-contribution",{
        method:"POST",headers:{...readerHeaders(member,sessionId),"Content-Type":"application/json"},
        body:JSON.stringify({[reply?"reply_id":"contribution_id"]:id,member,...change}),
        signal:AbortSignal.timeout?.(20000)
      });
      data=await response.json();
      if(response.status>=500||!data)throw Error();
    }catch{
      throw Object.assign(Error("Oy bilgileri alınamadı. Bağlantınızı kontrol edin."),{uncertain:true});
    }
    if(!response.ok)throw Object.assign(Error(data.error),{refresh:data.refresh});
    return data;
  }
  async function open(sign,trigger){
    if(!simulate&&!isSignedIn){
      signInFromReader(trigger,openSignIn,id,edition,compact&&!reply);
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
      setPoints(String(Math.sign(data.previous)===sign?Math.abs(data.previous):1));
    }catch(error){setMessage(error.message)}
    finally{setBusy(false)}
  }
  async function confirm(){
    if(busy || !preview?.allowed)return;
    setBusy(true);
    setMessage("");
    try{
      const outcome=await submitVoteOnce(requestVote,{value:direction*points,expected:balance});
      if(!dialog.current)return;
      if("message" in outcome){
        setBalance(outcome.balance);
        setMessage(outcome.message);
        return;
      }
      dialog.current.close();
      await onSaved(outcome.result);
    }catch(error){
      setMessage(error.message);
    }
    finally{setBusy(false)}
  }
  const usage=balance&&dailyVoteUsage(balance);
  const limit=balance && voteLimit(balance,direction);
  const preview=balance && points!==null && votePreview(balance,direction,points);
  const context=voteContext(reply,total,balance?.factor);
  const yes=reply?"Yanıta olumlu puan ver":"Sonraki baskıda olsun";
  const no=reply?"Yanıta olumsuz puan ver":"Sonraki baskıda olmasın";
  const label=direction>0?yes:no;
  const button={border:0,borderRadius:12,padding:"10px 14px",color:"white",cursor:"pointer"};
  return <>
    {compact?<button disabled={!isLoaded||busy} style={{...button,background:"#892d3e"}} onClick={e=>open(1,e.currentTarget)}>Oyla</button>:<>
    <button disabled={(!simulate&&!isLoaded)||busy} style={{...button,background:"#155844"}} onClick={e=>open(1,e.currentTarget)}>{yes}</button>
    <button disabled={(!simulate&&!isLoaded)||busy} style={{...button,background:"#892d3e"}} onClick={e=>open(-1,e.currentTarget)}>{no}</button></>}
    <dialog ref={dialog} aria-label={label} style={{border:0,borderRadius:18,padding:24,width:"min(390px,94vw)",boxSizing:"border-box",color:"#193b37"}}>
      <h3>{simulate?"Deneme · ":""}{label}</h3>
      {title&&<p style={{overflowWrap:"anywhere"}}><strong>{title}</strong><br/>{context.label} · {context.score}</p>}
      {compact&&<div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{[1,-1].map(sign=><button key={sign} disabled={busy||!balance} aria-pressed={direction===sign} style={{...button,background:direction===sign?(sign===1?"#155844":"#892d3e"):"#e3e8e8",color:direction===sign?"white":"#143b39"}} onClick={()=>{if(direction!==sign){setDirection(sign);setPoints(String(Math.sign(balance?.previous)===sign?Math.abs(balance.previous):1));setMessage("")}}}>{sign===1?yes:no}</button>)}</div>}
      {reply&&<p>Yanıt puanları da günlük ortak bakiyenizden düşer.</p>}
      {balance && <>
        <p>{context.weight}</p>
        {usage&&<div style={{background:"#f5f1e7",padding:12,borderRadius:10}}>
          <strong>Tüm kitaplardaki günlük puanlarınız</strong>
          <table style={{width:"100%",textAlign:"left",marginTop:8}}>
            <thead><tr><th scope="col">Oy</th><th scope="col">Kullanılan</th><th scope="col">Kalan</th></tr></thead>
            <tbody>
              <tr style={{color:"#155844"}}><th scope="row">Olumlu</th><td>{usage.positive}</td><td><b>{balance.positive}</b></td></tr>
              <tr style={{color:"#892d3e"}}><th scope="row">Olumsuz</th><td>{usage.negative}</td><td><b>{balance.negative}</b></td></tr>
            </tbody>
          </table>
        </div>}
        {balance.previous!==0 && <p>Mevcut oyunuz {balance.previous}</p>}
        <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap"}}>
          <label>Puanınız{" "}
            <input type="text" inputMode="numeric" autoComplete="off" value={input}
              style={{width:"4em",fontSize:16,padding:8,border:"1px solid #849c95",borderRadius:8}}
              aria-invalid={!preview?.allowed} disabled={busy||!limit} onChange={e=>setPoints(e.target.value)}/>
          </label>
          {limit>0 && <button type="button" disabled={busy} onClick={()=>setPoints(String(limit))}>En yüksek · {limit}</button>}
        </div>
        <input aria-label="Puanı kaydırarak seç" style={{width:"100%",accentColor:"#155844",minHeight:32}}
          type="range" min="1" max={limit||1} value={Math.min(points??1,limit||1)}
          disabled={busy||!limit} onChange={e=>setPoints(e.target.value)}/>
        {preview && limit>0 && <p>{balance.factor===4?"Kitap mührünüzle ":""}{points} × {balance.factor} = <strong>{direction>0?"+":"−"}{Math.abs(preview.score)}</strong></p>}
        <div aria-live="polite" style={{padding:"0.75rem",marginBottom:"1rem",borderRadius:10,background:preview?.allowed?"#edf6ef":"#fff0ec"}}>
          {!preview ? "1 ile 100 arasında bir tam sayı girin." : preview.allowed ? <>
            <strong>Onaydan sonra kalan puan</strong>
            <p>{preview.afterPositive} olumlu · {preview.afterNegative} olumsuz</p>
            {preview.cost<0 ? (-preview.cost)+" puan iade edilecek." : preview.cost+" puan kullanılacak."}
            {preview.refund>0 && <p>Önceki yönde bugün kullandığınız {preview.refund} puan iade edilecek.</p>}
          </> : limit>0
            ? "Bu yönde en fazla "+limit+" puan verebilirsiniz."
            : "Bu yönde bugün kullanabileceğiniz puan kalmadı."}
        </div>
        <button disabled={busy||!preview?.allowed} onClick={confirm}>Oyu onayla</button>{" "}
      </>}
      <button onClick={()=>dialog.current.close()}>Kapat</button>
      <div role="status">{busy?"İşleniyor…":message}</div>
    </dialog>
  </>;
}
