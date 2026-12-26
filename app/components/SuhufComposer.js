"use client";
import {readerHeaders} from "../lib/readerReplies.mjs";
import {useState} from "react";
import {kinds,postInput,quoteReview} from "../lib/suhufPosts.mjs";
import SuhufMedia from "./SuhufMedia";
import {accepted,mediaKind} from "../lib/localMedia.mjs";
import s from "./suhuf.module.css";
export default function SuhufComposer({liveReference,scope,userId,sessionId,entry,offline,done,cancel}){
 const [draft,set]=useState(entry);
 const [busy,lock]=useState(false),[error,warn]=useState("");
 const update=change=>{set(prev=>({...prev,...change}));warn("")};
 const [rejected,reject]=useState(null);
 const {reference,blocked,rescue}=quoteReview(draft,liveReference,rejected);
 async function submit(published,content=draft){
   if(busy||blocked&&(published||content!==rescue))return;
   const {localFile,reference,...input}={...content,published};
   if(input.media&&!input.body.trim())input.body={image:"Fotoğraf",video:"Görüntü aktarımı",audio:"Ses kaydı"}[input.media];
   const fields=postInput(input);
   if(!fields){warn("Metni doldurun. Makalede başlık, kitap alıntısında kaynak gereklidir.");return}
   lock(true);
   try{
     let result={added:entry.added||new Date().toISOString(),revision:fields.revision};
     if(!offline){
       const form=new FormData();
       form.set("post",JSON.stringify({...input,viewer:userId}));
       if(localFile)form.set("file",localFile);
       const res=await fetch("/api/suhuf-post",{method:"POST",headers:readerHeaders(userId,sessionId),body:form});
       result=await res.json();
       if(!res.ok&&result.unavailable){reject(liveReference);return}
       if(!res.ok)throw Error(result.error||"Gönderi kaydedilemedi.");
     }
     done({...input,reference:offline?reference:null,...fields,...result,localFile:offline?localFile:null,removeMedia:false});
   }catch(e){warn(e.message)}finally{lock(false)}
 }
 return <section className={s.composer}>
   <fieldset disabled={busy}><legend>{entry.revision?"Gönderiyi düzenle":"Yeni paylaşım"}</legend>
    {draft.quoted&&<blockquote>{reference?<><b>@{reference.handle}</b><p dir="auto">{reference.excerpt}{reference.more?"…":""}</p></>:"Kaynak şu anda görüntülenemiyor."}</blockquote>}
    <div>{Object.entries(kinds).map(([k,label])=><button key={k} aria-pressed={k===draft.kind} onClick={()=>update({kind:k})}>{label}</button>)}</div>
    <label>Fotoğraf, görüntü aktarımı veya ses · En fazla 3 MiB
      <input type="file" accept={accepted} onChange={e=>{
        const file=e.target.files?.[0];e.target.value="";
        if(!file)return;
        const kind=mediaKind(file);
        if(!kind||file.size>3*1024*1024){warn("Desteklenen biçimde, en fazla 3 MiB dosya seçin.");return}
        update({media:kind,localFile:file,removeMedia:false});
      }}/>
    </label>
    <SuhufMedia scope={scope} item={draft}/>
    {draft.media&&<button onClick={()=>update({localFile:null,media:null,removeMedia:true})}>Medyayı kaldır</button>}
    <label>Başlık<input value={draft.title} onChange={e=>update({title:e.target.value})}/></label>
    <label>{draft.kind==="quote"?"Alıntı":"Metin"}<textarea dir="auto" rows={8} value={draft.body} onChange={e=>update({body:e.target.value})}/></label>
    <label>{draft.kind==="quote"?"Kitap, yazar ve sayfa":"Kaynak (isteğe bağlı)"}<input value={draft.source} onChange={e=>update({source:e.target.value})}/></label>
    <label><input type="checkbox" checked={draft.pinned} onChange={e=>update({pinned:e.target.checked})}/> Üste sabitle</label>
    <p role="status">{error||(offline?"Deneme · Bu paylaşım yalnızca bu sayfa açıkken görünür.":"Taslaklar ziyaretçilere gösterilmez.")}</p>
    {rescue&&<div>
      <p>Kaynak doğrulanamadı. Kendi yazınızı ve eklediğiniz dosyayı alıntı olmadan saklayabilirsiniz. Taslak yalnızca size görünür.</p>
      <button type="button" onClick={()=>submit(false,rescue)}>Alıntı olmadan taslağa kaydet</button>
    </div>}
    <button disabled={blocked} onClick={()=>submit(false)}>{draft.published?"Taslağa geri al":"Taslağı kaydet"}</button>
    <button disabled={blocked} onClick={()=>submit(true)}>{offline?"Akışta dene":draft.published?"Güncelle":"Yayımla"}</button>
    <button onClick={cancel}>Vazgeç</button>
   </fieldset>
 </section>
}
