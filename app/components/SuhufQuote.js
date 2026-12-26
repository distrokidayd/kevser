"use client";
import {useRef,useEffect,useMemo} from "react";
import {useAuth,SignInButton} from "@clerk/nextjs";
import SuhufComposer from "./SuhufComposer";
import {liveQuote} from "../lib/suhufPosts.mjs";
import s from "./suhuf.module.css";

export default function SuhufQuote({item,allow,start}){
 const {userId,isLoaded}=useAuth();
 const ref=item.reference;
 function begin(){
   start({section:"posts",kind:"note",title:"",body:"",source:"",key:"p-"+crypto.randomUUID(),
     pinned:false,published:false,revision:0,quoted:true,quoteId:item.key.slice(2)});
 }
 return <>
   {item.quoted&&<blockquote>{ref?<><a href={"/@"+ref.handle+"#posts-"+ref.key}>
     {ref.name} · @{ref.handle} ↗</a>
     {ref.title&&<h3>{ref.title}</h3>}<p dir="auto">{ref.excerpt}{ref.more?"…":""}</p>
     {ref.media&&<small>Medya özgün gönderide görüntülenir.</small>}</>:"Kaynak şu anda görüntülenemiyor."}</blockquote>}
   {allow&&isLoaded&&(userId?<button onClick={begin}>Alıntıla</button>:<SignInButton mode="modal"><button>Alıntıla</button></SignInButton>)}
 </>;
}

export function QuoteDialog({page,draft,userId,sessionId,close}){
 const panel=useRef(null);
 const source=useMemo(()=>liveQuote(page,draft.quoteId),[page,draft.quoteId]);
 useEffect(()=>{panel.current.showModal()},[]);
 return <dialog className={s.quoteDialog} ref={panel} aria-label="Suhuf sayfamda alıntıla" onCancel={e=>e.preventDefault()}>
   <h2>Suhuf sayfamda alıntıla</h2>
   <p>Kaynak gizlenirse alıntı metni de gizlenir. Kendi yazınız kalır.</p>
   <SuhufComposer sessionId={sessionId} userId={userId} entry={draft} offline={false}
     liveReference={source} cancel={()=>close("")} done={entry=>{
       close(!entry.quoted?"Yazınız alıntı olmadan taslaklara kaydedildi.":entry.published?"Alıntı Suhuf sayfanızda yayımlandı.":"Alıntı taslaklara kaydedildi.");
     }}/>
 </dialog>;
}
