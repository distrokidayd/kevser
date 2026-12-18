"use client";
import {useState,useEffect} from "react";
import {useParams} from "next/navigation";
import {useAuth,SignInButton} from "@clerk/nextjs";

import {editionTranslator} from "../lib/discussionShelf.mjs";
import {trialKey} from "../lib/socialInbox.mjs";

function Controls({target,kind,trial,userId,enabled,name}){
 const key=trialKey(userId,kind,target);
 const [state,set]=useState(null),[busy,lock]=useState(false),[error,warn]=useState(false);
 const member=kind==="member";
 const allowed=!!userId&&!!target&&(!member||target!==userId)&&(enabled||trial);
 async function action(operation,signal){
   lock(true);warn(false);
   try{
     let result;
     if(trial){
       result=JSON.parse(sessionStorage.getItem(key)||'{"following":false,"relation":"none"}');
       if(operation==="follow"||operation==="unfollow")result.following=operation==="follow";
       if(operation==="request"||operation==="cancel")result.relation=operation==="request"?"sent":"none";
       if(operation!=="read")sessionStorage.setItem(key,JSON.stringify({...result,name}));
     }else{
       const res=await fetch("/api/reader-relations",{method:"POST",headers:{"Content-Type":"application/json"},signal,body:JSON.stringify({operation,kind,target,member:userId})});
       if(!res.ok)throw Error();
       result=await res.json();
     }
     if(!signal?.aborted)set(result);
   }catch{if(!signal?.aborted)warn(true)}
   finally{if(!signal?.aborted)lock(false)}
 }
 useEffect(()=>{
   const ctrl=new AbortController();set(null);
   if(allowed)action("read",ctrl.signal);
   return ()=>ctrl.abort();
 },[key,allowed,trial]);
 if(!trial&&!enabled||member&&target===userId)return null;
 if(!userId)return <SignInButton mode="modal"><button>Giriş yap</button></SignInButton>;
 if(error)return <button onClick={()=>action("read")}>Durumu yeniden yükle</button>;
 if(!state)return <small>Yükleniyor…</small>;
 const btn=(op,label)=><button disabled={busy} onClick={()=>action(op)}>{label}</button>;
 return <>
   {state.following?btn("unfollow","✓ Takip ediliyor"):btn("follow","Takip et")}{" "}
   {member&&state.relation==="friend"&&<b>Arkadaşı</b>}
   {member&&state.relation==="sent"&&btn("cancel",trial?"İstek taslağını geri al":"İsteği geri al")}
   {member&&state.relation==="received"&&<>{btn("accept","Kabul et")} {btn("decline","Reddet")}</>}
   {member&&state.relation==="none"&&btn("request","Arkadaş ekle")}
 </>
}
export default function ReaderPeople({person,name,author,source,trial,enabled,edition,credits}){
 const translator=editionTranslator(edition);
 const {userId}=useAuth();
 const {lang}=useParams();
 const controls={userId,trial,enabled};
 function memberActions(credit,label){
   if(!credit?.member)return null;
   return <>
     <Controls {...controls} key={credit.member} target={credit.member} name={label} kind="member"/>
     {credit.source&&<a href={"/"+encodeURIComponent(lang)+"/okur/"+encodeURIComponent(credit.source)} style={{color:"#115954",textDecoration:"underline"}}> Sayfasına git →</a>}
   </>;
 }
 return <section>
   {trial&&<small>Takip ve arkadaşlık denemesi · Yalnızca bu sekmede görünür, istek veya bildirim gönderilmez.</small>}
   {person&&person!=="Siz"&&<p><strong>{name}</strong> · Katkı yazarı　<Controls {...controls} name={name} target={person} kind="member"/> {source&&<a href={"/"+encodeURIComponent(lang)+"/okur/"+encodeURIComponent(source)} style={{color:"#115954",textDecoration:"underline"}}>Sayfasına git →</a>}</p>}
   {author&&<p><strong>{author}</strong> · Kitabın yazarı　{memberActions(credits?.author,author)}{credits?.author&&<span> · Yeni kitaplar </span>}<Controls {...controls} target={author} kind="author"/></p>}
   {translator&&<p><strong>{translator}</strong> · İngilizce baskının çevirmeni　{memberActions(credits?.translator,translator)}</p>}
 </section>
}
