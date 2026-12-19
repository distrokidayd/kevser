"use client";
import {classicState,stalePrice} from "../lib/classicTrial.mjs";
import Link from "next/link";
import {useRouter} from "next/navigation";
import { useAuth, SignInButton } from "@clerk/nextjs";
import {pinEdition,editionReturn,selectionMessage} from "../lib/editionReturn.mjs";
import { useState } from "react";
import { priceText,workUrl } from "../lib/classicLabels";
import s from "./classicShelf.module.css";

export default function ClassicActions({edition,lang,library,detail=false,resume=false,priceShown=false}){
  const router=useRouter();
  const status=library.statuses[edition.id];
  const {isSignedIn,isLoaded,userId}=useAuth();
  const path=workUrl(lang,edition.work_id,edition.language,edition.id);
  const back=editionReturn(pinEdition(path,edition.id));
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const {paid,owned,pending,newlyFree,readable,known}=classicState(edition,status);
  const changed=!owned&&stalePrice(edition,library.prices);
  async function add(){
    if(!isSignedIn||!userId||busy||changed||!known||owned||pending)return;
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
    {changed&&<small role="alert">Bu baskının fiyat bilgisi değişti. Seçimden önce <button type="button" onClick={()=>{library.reload();router.refresh()}}>Fiyatı yenile</button></small>}
    {!changed&&newlyFree&&<small role="status">Bu baskı artık ücretsiz. Kitaplığınıza almak için seçiminizi onaylayın.</small>}
    {resume&&!changed&&!newlyFree&&isSignedIn&&<small role="status">{selectionMessage({owned,pending,paid,loading:library.loading,error:library.error})}</small>}
    {isLoaded&&!isSignedIn?<SignInButton mode="modal" forceRedirectUrl={back} signUpForceRedirectUrl={back}>
      <button type="button" className={s.add}>{label}</button>
    </SignInButton>:<button type="button" className={s.add} onClick={add} disabled={changed||!known||!isLoaded||library.loading||library.error||busy||owned||pending}>{changed?"Fiyatı kontrol edin":busy?"Ekleniyor…":owned?"Kitaplığımda":pending?"Satın alınmayı bekliyor":label}</button>}
    {library.trial&&<small>{library.storageError?"Bu sekmede seçim kaydedilemedi.":"Deneme seçimleri yalnızca bu sekmede saklanır."}</small>}
    {library.error&&<button onClick={library.reload}>Kitaplığı yeniden yükle</button>}
    {paid&&!changed&&!priceShown&&<small>{priceText(edition.price_kurus)}</small>}
    {!detail&&<Link className={s.detail} href={path}>Kitap sayfasına git</Link>}
    {detail&&!changed&&readable&&<a className={s.detail} href={access}>Baskıyı aç</a>}
    {(owned||pending)&&<Link href={"/"+lang+"/profile?sekme=kitaplik"}>Kitaplığımı aç</Link>}
    {error&&<small role="alert">{error}</small>}
  </div>
}
