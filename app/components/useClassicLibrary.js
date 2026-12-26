"use client";
import {useEffect,useState} from "react";
import {readerHeaders} from "../lib/readerReplies.mjs";
import {useAuth} from "@clerk/nextjs";
import {pendingOffers,watchClassicShelf,currentShelf,changeTrial,mergeTrial,trialIds,shelfPrices} from "../lib/classicTrial.mjs";
export default function useClassicLibrary(){
 const {userId:id,sessionId,isLoaded}=useAuth();
 const [snapshot,setSnapshot]=useState({}),[revision,refresh]=useState(0);
 useEffect(()=>{
   if(!isLoaded||!id||!sessionId){setSnapshot({});return}
   return watchClassicShelf(window,signal=>fetch("/api/classic-library",{signal,headers:readerHeaders(id,sessionId),cache:"no-store"}).then(async r=>{
     if(!r.ok)throw Error();
     const {items,trialCatalog,member}=await r.json();
     if(member!==id)throw Error();
     let merged=items,storageError=false;
     if(trialCatalog){
       merged=pendingOffers(items,trialCatalog);
       try{merged=mergeTrial(merged,trialCatalog,trialIds(sessionStorage,id))}
       catch{storageError=true}
     }
     if(!signal.aborted)setSnapshot({id,sessionId,items:merged,prices:shelfPrices(trialCatalog?[]:items,trialCatalog||[]),trial:!!trialCatalog,storageError});
   }).catch(()=>{if(!signal.aborted)setSnapshot({id,sessionId,error:true})}),()=>setSnapshot({}));
 },[id,sessionId,isLoaded,revision]);
 const current=isLoaded?currentShelf(snapshot,id,sessionId):null;
 const items=current?.items||[];
 const trial=!!current?.trial;
 function select(edition,add){
   if(!trial)return;
   try{changeTrial(sessionStorage,id,edition,add);refresh(n=>n+1)}
   catch{setSnapshot(s=>({...s,storageError:true}))}
 }
 const unavailable=new Set(items.filter(row=>row.unavailable).map(row=>row.edition_id));
 return {items,trial,select,unavailable,prices:current?.prices,storageError:trial&&current.storageError,error:!!current?.error,loading:!isLoaded||!!id&&!current,statuses:Object.fromEntries(items.map(i=>[i.edition_id,i.status])),reload:()=>refresh(n=>n+1)};
}
