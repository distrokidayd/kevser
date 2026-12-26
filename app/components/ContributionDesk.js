"use client";
import SealReturn from "./SealReturn";
import {writtenSealRequired} from "../lib/watchSeal.mjs";
import {useLanguage} from "../context/LanguageContext";
import {readerHeaders} from "../lib/readerReplies.mjs";
import {useState,useEffect,useRef} from "react";
import {WrittenCard} from "./ReaderBook";
import {writtenCardPreview} from "../lib/cardPreview.mjs";
import {editionChoices} from "../lib/editionChoices.mjs";
import {replyPages} from "../lib/replyPages.mjs";
import {useAuth} from "@clerk/nextjs";
import {watchWritten,draftAccess,canSendReview,exportWritten,importWritten,saveWritten,readWritten,writtenList,writtenSubmission,sectionLabel,writtenTarget} from "../lib/writtenDrafts.mjs";
import {mediaSlot,mediaTarget} from "../lib/mediaSlot.mjs";
import {languageNames} from "../lib/classicLabels";
export default function ContributionDesk({sealUrl,usageVersion,guestCopy,clearCopy,hidden,editionKey,editions,title,languageLabel,trial,slug,onSaved}){
 const {userId,sessionId,isLoaded}=useAuth();
 const [left,showLeft]=useState(null),[version,reload]=useState(0);
 const enabled=isLoaded&&userId&&sessionId&&!trial&&!hidden;
 useEffect(()=>{
   showLeft(null);
   if(!enabled)return;
   let active=true,timer,controller;
   async function check(){
     clearTimeout(timer);
     controller?.abort();
     if(!active||document.hidden)return;
     controller=new AbortController();
     const {signal}=controller;
     try{
       const res=await fetch("/api/create-contribution",{headers:readerHeaders(userId,sessionId),cache:"no-store",signal});
       if(!res.ok)throw Error();
       const {remaining,renewIn}=await res.json();
       if(!active||signal.aborted)return;
       if(!Number.isInteger(remaining)||remaining<0||remaining>3||!Number.isFinite(renewIn))throw Error();
       showLeft(remaining);
       timer=setTimeout(check,Math.max(1000,renewIn+250));
     }catch{if(active&&!signal.aborted)showLeft(null)}
   }
   check();
   document.addEventListener("visibilitychange",check);
   return ()=>{active=false;controller?.abort();clearTimeout(timer);document.removeEventListener("visibilitychange",check)};
 },[enabled,userId,sessionId,version,usageVersion]);
 const allowance=enabled&&left!==null?<p role="status">Bugün kalan katkı hakkınız <strong>{left} / 3</strong> · Tüm kitaplar için ortak. Türkiye saatiyle gece yarısı yenilenir. Taslaklar ve önizlemeler hakkınızı azaltmaz.</p>:null;
 const [compact,setCompact]=useState(false);
 const [page,setPage]=useState(0);
 const dialog=useRef(null),[review,setReview]=useState(null);
 const [busy,setBusy]=useState(false),[message,notify]=useState("");
 const [needsSeal,setNeedsSeal]=useState(false);
 const pending=useRef(null);
 useEffect(()=>()=>{pending.current?.abort()},[]);
 async function submit(){
   if(busy||!enabled||pending.current||!canSendReview(review,userId,editionKey,trial))return;
   const request=new AbortController();
   pending.current=request;
   setBusy(true);notify("");
   try{
     const res=await fetch("/api/create-contribution",{method:"POST",signal:request.signal,headers:{...readerHeaders(userId,sessionId),"Content-Type":"application/json"},
       body:JSON.stringify({member:userId,type:"commentary",book_slug:slug,origin:editionKey,draft:review.draft})});
     const result=await res.json();
     if(request.signal.aborted)return;
     if(res.ok||res.status===429)reload(v=>v+1);
     setNeedsSeal(writtenSealRequired(res.status,result));
     if(!res.ok||!result.ok)throw Error(result.error||"Gönderim doğrulanamadı.");
     setReview(null);notify("Katkınız kaydedildi.");
     try{await onSaved()}catch{notify("Katkınız kaydedildi. Listeyi yenilemek için sayfayı tekrar açın.")}
   }catch(err){if(!request.signal.aborted)notify(err.message||"Bağlantıyı kontrol edin.")}
   finally{pending.current=null;if(!request.signal.aborted)setBusy(false)}
 }
 const frame=useRef(null),[height,resize]=useState(1030);
 useEffect(()=>{
   if(hidden)frame.current?.contentWindow?.postMessage({type:"desk-hidden"},location.origin);
 },[hidden]);
 const {readingLanguage,loadingLanguage}=useLanguage();
 const params=new URLSearchParams({book:title+" · "+(languageLabel||editionKey)});
 for(const name of Object.values(languageNames))params.append("langOption",name);
 const choices=editionChoices(editions,editionKey,languageNames);
 for(const [id,label] of choices){
   params.append("editionId",id);
   params.append("edition",label);
 }
 const query=params.toString();
 const [readyQuery,ready]=useState(null);
 useEffect(()=>{
   if(!loadingLanguage&&readyQuery===query)
     frame.current?.contentWindow?.postMessage({type:"written-result",preferredLanguage:readingLanguage},location.origin);
 },[loadingLanguage,readingLanguage,readyQuery,query]);
 useEffect(()=>{
   if(!guestCopy||hidden||!isLoaded||userId||guestCopy.edition!==editionKey)return;
   frame.current?.scrollIntoView({block:"start"});
   if(readyQuery!==query||!frame.current?.contentWindow)return;
   frame.current.contentWindow.postMessage({type:"written-result",guestPassage:guestCopy.draft},location.origin);
   clearCopy(null);
 },[guestCopy,clearCopy,hidden,isLoaded,userId,editionKey,readyQuery,query]);
 useEffect(()=>{
   const allowed=new URLSearchParams(query).getAll("editionId");
   function respond(result){
     frame.current?.contentWindow?.postMessage({type:"written-result",...result},location.origin);
   }
   function handle({action,draft,version,raw}){
     const access=draftAccess(isLoaded,userId,action);
     if(access==="wait")return;
     if(access==="guest"){respond({guest:true});return}
     try{
       if(action==="export"||action==="import"){
         try{
           if(action==="export"){
             respond({backup:exportWritten(editionKey,draft),message:"Yazı yedeği hazırlandı."});
           }else{
             const saved=importWritten(localStorage,userId,editionKey,raw,allowed);
             respond({list:writtenList(localStorage,userId,editionKey),version:saved,message:"Yeni sürüm kaydedildi. Formdaki yazı korunuyor. İçe aktardığınız taslağı görmek için Sürümü aç düğmesine basın."});
           }
         }catch(e){
           respond({message:e.name==="QuotaExceededError"?"Tarayıcıda yeterli alan yok. Dosyanızı saklayın.":e.message||"Dosya işlenemedi."});
         }
       }else if(action==="review"){
         try{
           const fields=writtenSubmission(draft);
           if(fields.p_linked.some(id=>!allowed.includes(id)))throw Error("Bağlı baskıları kontrol edin.");
           setNeedsSeal(false);setCompact(access==="preview");setPage(0);setReview({member:userId,edition:editionKey,draft,fields,card:writtenCardPreview(fields),pages:replyPages(fields.p_content,180)});notify("");
           dialog.current.showModal();dialog.current.scrollTop=0;
         }catch(e){respond({guest:access==="preview",message:e.message})}
       }else if(action==="read"){
         let unavailableCount=0;
         const row=readWritten(localStorage,userId,editionKey,version,allowed,n=>{unavailableCount=n});
         respond({draft:row,message:!row?"Taslak bulunamadı.":unavailableCount?
           "Kayıtlı sürüm açıldı. Artık listede bulunmayan "+unavailableCount+" baskı seçilmedi. Göndermeden önce bağlı baskıları kontrol edin.":"Kayıtlı sürüm açıldı."});
       }else if(action==="list"||action==="save"){
         const saved=action==="save"?saveWritten(localStorage,userId,editionKey,draft,allowed):null;
         const list=writtenList(localStorage,userId,editionKey);
         const target=!saved&&writtenTarget(location.hash);
         const found=target&&list.some(row=>row.version===target);
         respond({list,mediaTarget:!saved&&mediaTarget(location.hash),version:saved||(found?target:null),fromProfile:!!target,
           message:saved?"Yeni sürüm bu tarayıcıya kaydedildi.":!target?"":found?
             "Kayıtlı sürüm seçildi. Yazıya devam etmek için Sürümü aç düğmesine basın.":
             "Bu sürüm, oturumunuz ve bu baskı için bu tarayıcıda bulunamadı."});
       }
     }catch{
       respond({message:"Taslağa erişilemedi. Yazını kaybetmemek için Metni indir seçeneğini kullan."});
     }
   }
   let active=true;
   async function media(request){
     if(!isLoaded||!userId)return;
     let result;
     try{result=await mediaSlot(userId,editionKey,request)}
     catch(err){result={error:err.name==="QuotaExceededError"?"Tarayıcı alanı doldu. Dosyayı indirin.":"Medya taslağına erişilemedi. Dosyanızı saklayın."}}
     if(active)frame.current?.contentWindow?.postMessage({type:"media-result",tab:request.tab,id:request.id,...result},location.origin);
   }
   function listen(e){
     if(e.origin!==location.origin||e.source!==frame.current?.contentWindow)return;
     if(e.data?.type==="media-draft")media(e.data);
     if(e.data?.type==="written-draft")handle(e.data);
     if(e.origin===location.origin&&e.source===frame.current?.contentWindow&&e.data?.type==="kevser-height"&&Number.isFinite(e.data.height))resize(Math.max(520,Math.min(4000,e.data.height+12)));
   }
   window.addEventListener("message",listen);
   function navigate(){
     if(!writtenTarget(location.hash)&&!mediaTarget(location.hash))return;
     frame.current?.scrollIntoView({block:"center"});
     handle({action:"list"});
   }
   const stopWatching=watchWritten(window,isLoaded&&userId,editionKey,()=>{
     if(!active)return;
     try{respond({refreshOnly:true,list:writtenList(localStorage,userId,editionKey)})}
     catch{respond({message:"Sürüm listesi yenilenemedi. Formdaki yazınız korunuyor."})}
   });
   window.addEventListener("hashchange",navigate);
   if(writtenTarget(location.hash)||mediaTarget(location.hash))navigate();else handle({action:"list"});
   return ()=>{
     active=false;
     stopWatching();
     window.removeEventListener("hashchange",navigate);
     window.removeEventListener("message",listen);
   };
 },[isLoaded,userId,editionKey,query]);
 return <>
 {allowance&&<div style={{color:"#fff6e4"}}>{allowance}</div>}
 <dialog ref={dialog} style={{margin:"auto",background:"#fffaf0",color:"#123343",padding:"clamp(16px,4vw,38px)",width:"min(94vw,780px)",maxHeight:"88dvh",overflow:"auto",borderRadius:14,overflowWrap:"anywhere"}} onClose={()=>setNeedsSeal(false)} onCancel={e=>{if(busy)e.preventDefault()}}>
   <button disabled={busy} onClick={()=>dialog.current.close()}>Kapat ×</button>
   {review&&<>{allowance}
    <p>{title} · {languageLabel} · {sectionLabel(review.fields.p_section)}</p>
    {compact?<WrittenCard preview={review.card} onExpand={()=>{setCompact(false);dialog.current.scrollTop=0}}/>:<>
    <button type="button" disabled={busy} onClick={()=>{setCompact(true);dialog.current.scrollTop=0}}>Kart görünümünü dene</button>
    <h2>{review.fields.p_title}</h2>
    <p>{review.fields.p_category} · {review.fields.p_language}</p>
    <i>{review.fields.p_summary}</i>
    <p key={page} dir="auto" tabIndex={0} style={{whiteSpace:"pre-wrap",font:"20px/1.6 Georgia",overflow:"auto",maxHeight:"35vh"}}>{review.pages[page]}</p>
    {review.pages.length>1&&<nav aria-label="Katkı önizleme sayfaları" style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8}}>
      <button type="button" disabled={!page} onClick={()=>setPage(page-1)}>← Önceki</button>
      <span aria-live="polite">Sayfa {page+1} / {review.pages.length}</span>
      <button type="button" disabled={page+1>=review.pages.length} onClick={()=>setPage(page+1)}>Sonraki →</button>
    </nav>}
    <p>{review.fields.p_linked.length?"Bağlı baskılar · "+review.fields.p_linked.map(id=>choices.get(id)||"Baskı artık mevcut değil").join(" / "):"Yalnız bu baskı"}</p>
    {!userId?<p>Misafir önizlemesi · Yazınız kaydedilmedi. Giriş yapmadan önce “Metni indir” ile bir kopya saklayın.</p>:!canSendReview(review,userId,editionKey,trial)?<p>Önizlemede yayımlama kapalı. Taslağınızı bu cihazda saklayabilirsiniz.</p>:
      <>
        {needsSeal&&enabled&&<SealReturn member={userId} sessionId={sessionId} slug={slug} url={sealUrl}
          required={needsSeal} busy={busy} setRequired={setNeedsSeal} setMessage={notify}/>}
        <button disabled={busy||!enabled} onClick={submit}>{busy?"Kaydediliyor…":needsSeal?"Gönderimi yeniden dene":"Onayla ve gönder"}</button>
      </>}
    </>}
   </>}
   <p role="status">{message}</p>
 </dialog>
 <iframe onLoad={()=>ready(query)} title="Katkı taslağı" ref={frame} loading="lazy" allow="camera 'self'; microphone 'self'" src={"/kevser/katki.html?"+query} style={{border:0,width:"100%",height,marginBlock:24}}/></>;
}
