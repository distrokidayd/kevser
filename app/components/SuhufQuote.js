"use client";
import {useRef,useState} from "react";
import {useAuth,SignInButton} from "@clerk/nextjs";
import SuhufComposer from "./SuhufComposer";
import s from "./suhuf.module.css";

export default function SuhufQuote({page,item,allow}){
 const {userId,isLoaded,sessionId}=useAuth();
 return <QuoteForm key={JSON.stringify([userId,sessionId,item.key])} {...{page,item,allow,userId,isLoaded,sessionId}}/>;
}
function QuoteForm({page,item,allow,userId,isLoaded,sessionId}){
 const panel=useRef(null);
 const [draft,setDraft]=useState(null),[saved,confirm]=useState("");
 const ref=item.reference;
 function begin(){
   confirm("");
   setDraft({section:"posts",kind:"note",title:"",body:"",source:"",key:"p-"+crypto.randomUUID(),
     pinned:false,published:false,revision:0,quoted:true,quoteId:item.key.slice(2),
     reference:{handle:page.handle,excerpt:item.body.slice(0,350),more:item.body.length>350}});
   panel.current.showModal();
 }
 return <>
   {item.quoted&&<blockquote>{ref?<><a href={"/@"+ref.handle+"#posts-"+ref.key}>
     {ref.name} · @{ref.handle} ↗</a>
     {ref.title&&<h3>{ref.title}</h3>}<p dir="auto">{ref.excerpt}{ref.more?"…":""}</p>
     {ref.media&&<small>Medya özgün gönderide görüntülenir.</small>}</>:"Kaynak şu anda görüntülenemiyor."}</blockquote>}
   {allow&&isLoaded&&(userId?<button onClick={begin}>Alıntıla</button>:<SignInButton mode="modal"><button>Alıntıla</button></SignInButton>)}
   {saved&&<p role="status">{saved} <a href="/tr/suhuf">Suhuf sayfama git →</a></p>}
   {allow&&userId&&<dialog className={s.quoteDialog} ref={panel} aria-label="Suhuf sayfamda alıntıla" onCancel={e=>e.preventDefault()} onClose={()=>setDraft(null)}>
    <h2>Suhuf sayfamda alıntıla</h2>
    <p>Kaynak gizlenirse alıntı metni de gizlenir. Kendi yazınız kalır.</p>
    {draft&&<SuhufComposer sessionId={sessionId} userId={userId} entry={draft} offline={false} cancel={()=>panel.current?.close()} done={entry=>{
      panel.current?.close();
      confirm(!entry.quoted?"Yazınız alıntı olmadan taslaklara kaydedildi.":entry.published?"Alıntı Suhuf sayfanızda yayımlandı.":"Alıntı taslaklara kaydedildi.");
    }}/>}
   </dialog>}
 </>;
}
