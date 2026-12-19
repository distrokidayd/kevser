"use client";
import {useEffect,useState} from "react";
import {useUser} from "@clerk/nextjs";
import {changeTrial,mergeTrial,trialIds,shelfPrices} from "../lib/classicTrial.mjs";
export default function useClassicLibrary(){
 const {user}=useUser();
 const id=user?.id;
 const [snapshot,setSnapshot]=useState({}),[revision,refresh]=useState(0);
 useEffect(()=>{
   const restore=event=>{if(event.persisted)refresh(n=>n+1)};
   const refocus=()=>refresh(n=>n+1);
   window.addEventListener("focus",refocus);
   window.addEventListener("pageshow",restore);
   return ()=>{window.removeEventListener("focus",refocus);window.removeEventListener("pageshow",restore)};
 },[]);
 useEffect(()=>{
   if(!id)return;
   const abort=new AbortController();
   fetch("/api/classic-library",{signal:abort.signal,cache:"no-store"}).then(async r=>{
     if(!r.ok)throw Error();
     const {items,trialCatalog,member}=await r.json();
     if(member!==id)throw Error();
     let merged=items,storageError=false;
     if(trialCatalog){
       try{merged=mergeTrial(items,trialCatalog,trialIds(sessionStorage,id))}
       catch{storageError=true}
     }
     if(!abort.signal.aborted)setSnapshot({id,items:merged,prices:shelfPrices(items,trialCatalog||[]),trial:!!trialCatalog,storageError});
   }).catch(()=>{if(!abort.signal.aborted)setSnapshot({id,error:true})});
   return ()=>abort.abort();
 },[id,revision]);
 const items=snapshot.id===id?snapshot.items||[]:[];
 const trial=!!id&&snapshot.id===id&&snapshot.trial;
 function select(edition,add){
   if(!trial)return;
   try{changeTrial(sessionStorage,id,edition,add);refresh(n=>n+1)}
   catch{setSnapshot(s=>({...s,storageError:true}))}
 }
 return {items,trial,select,prices:id&&snapshot.id===id?snapshot.prices:undefined,storageError:trial&&snapshot.storageError,error:!!id&&snapshot.id===id&&snapshot.error,loading:!!id&&snapshot.id!==id,statuses:Object.fromEntries(items.map(i=>[i.edition_id,i.status])),reload:()=>refresh(n=>n+1)};
}
