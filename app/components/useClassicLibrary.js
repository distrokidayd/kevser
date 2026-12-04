"use client";
import {useEffect,useState} from "react";
import {useUser} from "@clerk/nextjs";
export default function useClassicLibrary(){
 const {user}=useUser();
 const id=user?.id;
 const [snapshot,setSnapshot]=useState({}),[revision,refresh]=useState(0);
 useEffect(()=>{
   if(!id)return;
   const abort=new AbortController();
   fetch("/api/classic-library",{signal:abort.signal,cache:"no-store"}).then(async r=>{
     if(!r.ok)throw Error();
     const {items}=await r.json();
     if(!abort.signal.aborted)setSnapshot({id,items});
   }).catch(()=>{if(!abort.signal.aborted)setSnapshot({id,error:true})});
   return ()=>abort.abort();
 },[id,revision]);
 const items=snapshot.id===id?snapshot.items||[]:[];
 return {items,error:!!id&&snapshot.id===id&&snapshot.error,loading:!!id&&snapshot.id!==id,statuses:Object.fromEntries(items.map(i=>[i.edition_id,i.status])),reload:()=>refresh(n=>n+1)};
}
