"use client";
import Link from "next/link";
import { useAuth, useClerk } from "@clerk/nextjs";
import { useState } from "react";
import { priceText,workUrl } from "../lib/classicLabels";
import s from "./classicShelf.module.css";

export default function ClassicActions({edition,lang,library,detail=false}){
  const status=library.statuses[edition.id];
  const {isSignedIn,isLoaded}=useAuth();
  const {openSignIn}=useClerk();
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const paid=edition.price_kurus>0,owned=status==="owned",pending=status==="pending"&&paid;
  async function add(){
    if(!isSignedIn){openSignIn();return}
    if(library.trial){library.select(edition.id,true);return}
    setBusy(true);setError("");
    try{
      const r=await fetch("/api/classic-library",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({edition:edition.id})});
      const data=await r.json();
      if(!r.ok)throw Error(data.error);
      library.reload();
    }catch(err){setError(err.message||"Yeniden deneyin.")}finally{setBusy(false)}
  }
  const access="/api/classic-access/"+encodeURIComponent(edition.id)+"?lang="+lang;
  return <div className={s.actions}>
    <button className={s.add} onClick={add} disabled={!isLoaded||library.loading||library.error||busy||owned||pending}>{busy?"Ekleniyor…":owned?"Kitaplığımda":pending?"Satın alınmayı bekliyor":paid?"Satın alınmak üzere kitaplığa ekle":"Kitaplığıma ekle"}</button>
    {library.trial&&<small>{library.storageError?"Bu sekmede seçim kaydedilemedi.":"Deneme seçimleri yalnızca bu sekmede saklanır."}</small>}
    {library.error&&<button onClick={library.reload}>Kitaplığı yeniden yükle</button>}
    {paid&&<small>{priceText(edition.price_kurus)}</small>}
    {!detail&&<Link className={s.detail} href={workUrl(lang,edition.work_id,edition.language)}>Kitap sayfasına git</Link>}
    {detail&&(!paid||owned)&&<a className={s.detail} href={access}>Baskıyı aç</a>}
    {(owned||pending)&&<Link href={"/"+lang+"/profile?sekme=kitaplik"}>Kitaplığımı aç</Link>}
    {error&&<small role="alert">{error}</small>}
  </div>
}
