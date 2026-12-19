"use client";
import {classicState} from "../lib/classicTrial.mjs";
import Link from "next/link";
import { useAuth, SignInButton } from "@clerk/nextjs";
import {editionReturn,selectionMessage} from "../lib/editionReturn.mjs";
import { useState } from "react";
import { priceText,workUrl } from "../lib/classicLabels";
import s from "./classicShelf.module.css";

export default function ClassicActions({edition,lang,library,detail=false,resume=false,priceShown=false}){
  const status=library.statuses[edition.id];
  const {isSignedIn,isLoaded,userId}=useAuth();
  const path=workUrl(lang,edition.work_id,edition.language,edition.id);
  const back=editionReturn(path);
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const {paid,owned,pending,newlyFree,readable,known}=classicState(edition,status);
  async function add(){
    if(!isSignedIn||!userId||busy||!known||owned||pending)return;
    if(library.trial){library.select(edition.id,true);return}
    setBusy(true);setError("");
    try{
      const r=await fetch("/api/classic-library",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({edition:edition.id,member:userId})});
      const data=await r.json();
      if(!r.ok)throw Error(data.error);
      library.reload();
    }catch(err){setError(err.message||"Yeniden deneyin.")}finally{setBusy(false)}
  }
  const access="/api/classic-access/"+encodeURIComponent(edition.id)+"?lang="+lang;
  const label=!known?"Fiyat bilgisi alınamadı":newlyFree?"Ücretsiz olarak kitaplığıma ekle":paid?"Satın alınmak üzere kitaplığa ekle":"Kitaplığıma ekle";
  return <div className={s.actions} id={detail?"baski-secimi":undefined} style={detail?{scrollMarginTop:"9rem"}:undefined}>
    {newlyFree&&<small role="status">Bu baskı artık ücretsiz. Kitaplığınıza almak için seçiminizi onaylayın.</small>}
    {resume&&!newlyFree&&isSignedIn&&<small role="status">{selectionMessage({owned,pending,paid,loading:library.loading,error:library.error})}</small>}
    {isLoaded&&!isSignedIn?<SignInButton mode="modal" forceRedirectUrl={back} signUpForceRedirectUrl={back}>
      <button type="button" className={s.add}>{label}</button>
    </SignInButton>:<button type="button" className={s.add} onClick={add} disabled={!known||!isLoaded||library.loading||library.error||busy||owned||pending}>{busy?"Ekleniyor…":owned?"Kitaplığımda":pending?"Satın alınmayı bekliyor":label}</button>}
    {library.trial&&<small>{library.storageError?"Bu sekmede seçim kaydedilemedi.":"Deneme seçimleri yalnızca bu sekmede saklanır."}</small>}
    {library.error&&<button onClick={library.reload}>Kitaplığı yeniden yükle</button>}
    {paid&&!priceShown&&<small>{priceText(edition.price_kurus)}</small>}
    {!detail&&<Link className={s.detail} href={path}>Kitap sayfasına git</Link>}
    {detail&&readable&&<a className={s.detail} href={access}>Baskıyı aç</a>}
    {(owned||pending)&&<Link href={"/"+lang+"/profile?sekme=kitaplik"}>Kitaplığımı aç</Link>}
    {error&&<small role="alert">{error}</small>}
  </div>
}
