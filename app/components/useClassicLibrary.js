"use client";
import {useEffect,useState} from "react";
import {readerHeaders} from "../lib/readerReplies.mjs";
import {useAuth} from "@clerk/nextjs";
import {currentShelf,changeTrial,mergeTrial,trialIds,shelfPrices} from "../lib/classicTrial.mjs";
export default function useClassicLibrary(){
 const {userId:id,sessionId,isLoaded}=useAuth();
 const [snapshot,setSnapshot]=useState({}),[revision,refresh]=useState(0);
 useEffect(()=>{
   const restore=event=>{if(event.persisted)refresh(n=>n+1)};
   const refocus=()=>refresh(n=>n+1);
   window.addEventListener("focus",refocus);
   window.addEventListener("pageshow",restore);
   return ()=>{window.removeEventListener("focus",refocus);window.removeEventListener("pageshow",restore)};
 },[]);
 useEffect(()=>{
   if(!isLoaded||!id||!sessionId){setSnapshot({});return}
   const abort=new AbortController();
   fetch("/api/classic-library",{signal:abort.signal,headers:readerHeaders(id,sessionId),cache:"no-store"}).then(async r=>{
     if(!r.ok)throw Error();
     const {items,trialCatalog,member}=await r.json();
     if(member!==id)throw Error();
     let merged=items,storageError=false;
     if(trialCatalog){
       try{merged=mergeTrial(items,trialCatalog,trialIds(sessionStorage,id))}
       catch{storageError=true}
     }
     if(!abort.signal.aborted)setSnapshot({id,sessionId,items:merged,prices:shelfPrices(items,trialCatalog||[]),trial:!!trialCatalog,storageError});
   }).catch(()=>{if(!abort.signal.aborted)setSnapshot({id,sessionId,error:true})});
   return ()=>abort.abort();
 },[id,sessionId,isLoaded,revision]);
 const current=isLoaded?currentShelf(snapshot,id,sessionId):null;
 const items=current?.items||[];
 const trial=!!current?.trial;
 function select(edition,add){
   if(!trial)return;
   try{changeTrial(sessionStorage,id,edition,add);refresh(n=>n+1)}
   catch{setSnapshot(s=>({...s,storageError:true}))}
 }
 return {items,trial,select,prices:current?.prices,storageError:trial&&current.storageError,error:!!current?.error,loading:!isLoaded||!!id&&!current,statuses:Object.fromEntries(items.map(i=>[i.edition_id,i.status])),reload:()=>refresh(n=>n+1)};
}
