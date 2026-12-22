"use client";

import { useAuth, useUser } from "@clerk/nextjs";
import { useEffect, useState } from "react";

export default function CreateProfile() {
  const { user, isSignedIn, isLoaded } = useUser();

  useEffect(() => {
    if (!isLoaded) return;

    if (isSignedIn && user) {
      console.log("CREATE PROFILE TRIGGERED");

      fetch("/api/create-profile", {
        method: "POST"
      })
        .then(res => res.json())
        .then(data => console.log("API RESPONSE:", data))
        .catch(err => console.error("API ERROR:", err));
    }
  }, [isLoaded, isSignedIn, user]);

  return null;
}

export function PreviewProfile(){
 const {isLoaded,isSignedIn,userId,sessionId}=useAuth();
 if(!isLoaded||!isSignedIn||!userId||!sessionId)return null;
 return <TestAccount key={JSON.stringify([userId,sessionId])} id={userId} sessionId={sessionId}/>;
}
function TestAccount({id,sessionId}){
 const [state,set]=useState("loading");
 useEffect(()=>{
   const controller=new AbortController();
   fetch("/api/get-my-profile",{headers:{"x-kevser-member":id,"x-kevser-session":sessionId},cache:"no-store",signal:controller.signal}).then(async r=>{
     const d=await r.json();
     if(controller.signal.aborted)return;
     if(!r.ok||!d.success)return set("error");
     if(d.previewStatus==="ready")return set(d.profile?.id===id?"ready":"error");
     set(["new","ineligible"].includes(d.previewStatus)?d.previewStatus:"error");
   }).catch(()=>{if(!controller.signal.aborted)set("error")});
   return ()=>controller.abort();
 },[id,sessionId]);
 async function create(){
   set("saving");
   try{
     const r=await fetch("/api/create-profile",{method:"POST",headers:{"Content-Type":"application/json","x-kevser-session":sessionId},
       body:JSON.stringify({action:"create-test-profile",account:id})});
     const d=await r.json();
     if(d.previewStatus==="ineligible")return set("ineligible");
     set(r.ok&&d.ok&&d.data?.[0]?.id===id?"ready":"error");
   }catch{set("error")}
 }
 return <aside style={{background:"#fff5de",color:"#173843",padding:"14px 5%"}} aria-live="polite">
   <strong>Korumalı önizleme · </strong>
   {state==="ready"?"Deneme profilin hazır. Yalnızca örnek bilgiler kullan.":
    state==="new"?<>Yalnızca test hesabıyla devam et. Hesap kimliğin ve rastgele bir takma ad kaydedilir. Adın ve e-posta adresin aktarılmaz.{" "}
    <button type="button" onClick={create}>Deneme profili oluştur</button></>:
    state==="ineligible"?"Mevcut profil deneme işlemlerine uygun değil. Kayıt değiştirilmedi. Ayrı bir test hesabıyla giriş yap.":
    state==="error"?"Profil doğrulanamadı. Oturumunu kontrol edip sayfayı yenile.":
    state==="saving"?"Deneme profili oluşturuluyor…":"Deneme profili kontrol ediliyor…"}
 </aside>;
}
