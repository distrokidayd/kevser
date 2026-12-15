"use client";
import {useRef,useState} from "react";

export default function VoteDialog({id,onSaved}){
  const dialog=useRef(null);
  const [direction,setDirection]=useState(1);
  const [points,setPoints]=useState(1);
  const [balance,setBalance]=useState(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  async function requestVote(change){
    const response=await fetch("/api/vote-contribution",{
      method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({contribution_id:id,...change})
    });
    const data=await response.json();
    if(!response.ok)throw Error(data.error);
    return data;
  }
  async function open(sign){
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
    setBusy(true);
    try{
      await requestVote({value:direction*points,expected:balance});
      dialog.current.close();
      await onSaved();
    }catch(error){setMessage(error.message)}
    finally{setBusy(false)}
  }
  const same=balance && Math.sign(balance.previous)===direction;
  const cost=same?Math.max(-balance.paid,points-Math.abs(balance.previous)):points;
  const available=direction>0?balance?.positive:balance?.negative;
  const label=direction>0?"Sonraki baskıda olsun":"Sonraki baskıda olmasın";
  const button={border:0,borderRadius:12,padding:"10px 14px",color:"white",cursor:"pointer"};
  return <>
    <button disabled={busy} style={{...button,background:"#155844"}} onClick={()=>open(1)}>Sonraki baskıda olsun</button>
    <button disabled={busy} style={{...button,background:"#892d3e"}} onClick={()=>open(-1)}>Sonraki baskıda olmasın</button>
    <dialog ref={dialog} aria-label={label} style={{border:0,borderRadius:18,padding:24,width:"min(390px,80vw)",color:"#193b37"}}>
      <h3>{label}</h3>
      {balance && <>
        <p>Kalan hak · {balance.positive} olumlu · {balance.negative} olumsuz</p>
        {balance.previous!==0 && <p>Mevcut oyunuz {balance.previous}</p>}
        <label>Puanınız · {points}
          <input style={{width:"100%",accentColor:"#155844"}} type="range" min="1" max="100" value={points}
            disabled={busy} onChange={e=>setPoints(Number(e.target.value))}/>
        </label>
        <p>{balance.factor===4?"Kitap mührünüzle ":""}{points} × {balance.factor} = <strong>{direction>0?"+":"−"}{points*balance.factor}</strong></p>
        <p>{cost>available?"Günlük hakkınızı aşıyorsunuz.":cost<0?(-cost)+" puan iade edilecek.":cost+" puan kullanılacak."}</p>
        {!same && balance.paid>0 && <p>Önceki yönde bugün kullandığınız {balance.paid} puan iade edilecek.</p>}
        <button disabled={busy||cost>available} onClick={confirm}>Oyu onayla</button>{" "}
      </>}
      <button onClick={()=>dialog.current.close()}>Kapat</button>
      <div role="status">{busy?"İşleniyor…":message}</div>
    </dialog>
  </>;
}
