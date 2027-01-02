"use client";
import {useState,useEffect} from "react";
import {useParams} from "next/navigation";
import {useAuth,SignInButton} from "@clerk/nextjs";

import {readerPeople} from "../lib/readerPeople.mjs";
import {trialKey} from "../lib/socialInbox.mjs";
import ReaderMessages from "./ReaderMessages";

// Only mounted controls in the same session share a relationship and its pending request.
const activeRelations=new Map();
export function Controls(props){
 const {sessionId}=useAuth();
 const {target,kind,trial,userId,enabled}=props;
 const scope=JSON.stringify([userId,sessionId,kind,target,!!trial,!!enabled]);
 return <RelationActions key={scope} {...props} scope={scope} sessionId={sessionId}/>;
}
function RelationActions({target,kind,trial,userId,enabled,name,sessionId,scope}){
 const key=trialKey(userId,kind,target);
 const [{state,busy,error},update]=useState({});
 const member=kind==="member";
 const allowed=!!userId&&!!target&&(!member||target!==userId)&&(enabled||trial);
 async function action(operation){
   const entry=activeRelations.get(scope);
   if(!entry||entry.value.busy)return;
   const {signal}=entry.controller;
   function publish(value){
     if(signal.aborted)return;
     entry.value=value;
     entry.listeners.forEach(listener=>listener(value));
   }
   publish({state:entry.value.state,busy:true});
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
     publish({state:result});
   }catch{publish({error:true})}
 }
 useEffect(()=>{
   if(!allowed)return;
   let entry=activeRelations.get(scope);
   if(!entry){
     entry={controller:new AbortController(),listeners:new Set(),value:{}};
     activeRelations.set(scope,entry);
   }
   entry.listeners.add(update);
   if(entry.listeners.size===1)action("read");
   else update(entry.value);
   return ()=>{
     entry.listeners.delete(update);
     if(!entry.listeners.size){
       entry.controller.abort();
       activeRelations.delete(scope);
     }
   };
 },[scope,allowed]);
 if(!trial&&!enabled||member&&target===userId)return null;
 if(!userId)return <SignInButton mode="modal"><button onClick={e=>e.currentTarget.closest("dialog[open]")?.close()}>Giriş yap</button></SignInButton>;
 if(error)return <button onClick={()=>action("read")}>Durumu yeniden yükle</button>;
 if(!state)return <small>Yükleniyor…</small>;
 const btn=(op,label)=><button disabled={busy} onClick={()=>action(op)}>{label}</button>;
 return <>
   {state.following?btn("unfollow","✓ Takip ediliyor"):btn("follow","Takip et")}{" "}
   {member&&state.relation==="friend"&&<b>Arkadaşı</b>}
   {member&&!trial&&sessionId&&state.relation==="friend"&&state.messages===true&&
     <ReaderMessages {...{userId,sessionId,name}} peer={target}/>}
   {member&&state.relation==="sent"&&btn("cancel",trial?"İstek taslağını geri al":"İsteği geri al")}
   {member&&state.relation==="received"&&<>{btn("accept","Kabul et")} {btn("decline","Reddet")}</>}
   {member&&state.relation==="none"&&btn("request","Arkadaş ekle")}
 </>
}
export default function ReaderPeople({trial,enabled,suhufHandle,...props}){
 const {userId}=useAuth();
 const {lang}=useParams();
 const controls={userId,trial,enabled};
 const handleFor=row=>row.member===props.person&&suhufHandle!==undefined?suhufHandle:row.handle;
 return <section>
   {trial&&<small>Takip ve arkadaşlık denemesi · Yalnızca bu sekmede görünür, istek veya bildirim gönderilmez.</small>}
   {readerPeople(props).map(row=><div key={row.key} style={{marginBlock:14}}>
     {row.labels.map(({role,label,display})=><div key={role}><strong>{display}</strong> · {label}</div>)}
     {row.member&&<Controls {...controls} target={row.member} name={row.labels[0].display} kind="member"/>}
     {row.member&&(handleFor(row))&&<a href={"/@"+encodeURIComponent(handleFor(row))} style={{color:"#115954",textDecoration:"underline"}}> @{handleFor(row)} · Sayfasına git →</a>}
     {row.source&&handleFor(row)===undefined&&<a href={"/"+encodeURIComponent(lang)+"/okur/"+encodeURIComponent(row.source)} style={{color:"#115954",textDecoration:"underline"}}> Sayfasına git →</a>}
     {row.booksBy&&(trial||enabled)&&<div style={{marginTop:6}}>
       Yeni kitaplar · <Controls {...controls} key={row.booksBy} target={row.booksBy} kind="author"/>
     </div>}
   </div>)}
 </section>
}
