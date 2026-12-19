"use client";
import {useEffect,useState} from "react";
import {useAuth} from "@clerk/nextjs";
import books from "../lib/klasikler.json";
import samples from "../lib/popularSamples.json";
import {languageNames,priceText} from "../lib/classicLabels";
import shelf from "./illustrated.module.css";
import {watchCatalog,draftChanged,savedCatalogIds,previewShelf,adminEditionLabel,catalogRows,editablePrice,amount,catalogDraft,checkDraft} from "../lib/catalogDraft.mjs";
import {Cover} from "./IllustratedCatalog";

const field={padding:10,maxWidth:"100%",borderRadius:8,color:"#0f3641",background:"#fff",border:"1px solid #9fafa9"};
const button={...field,background:"#145553",color:"white",cursor:"pointer"};
const asPrice=n=>(n/100).toFixed(2).replace(".",",");

function ShelfPreview({rows,row,value,url}){
 const [showDraft,toggle]=useState(true);
 const cards=previewShelf(rows,row,showDraft?{price:value,url}:null);
 return <details style={{width:"100%",minWidth:0}}>
  <summary style={{cursor:"pointer",fontWeight:600,paddingBlock:10}}>Katalogda karşılaştır</summary>
  <p>İlk kart seçtiğiniz baskıdır. Diğer kitaplar mevcut katalogdan gösterilir.</p>
  <div role="group" aria-label="Katalog görünümü" style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:10}}>
   {[[true,"Taslağı göster"],[false,"Mevcut hâlini göster"]].map(([draft,label])=>
     <button key={label} type="button" aria-pressed={showDraft===draft} style={showDraft===draft?button:field} onClick={()=>toggle(draft)}>{label}</button>)}
  </div>
  <div className={row.sample?shelf.day:shelf.night} style={{background:"var(--bg)",color:"var(--text)",padding:"18px 12px 32px",borderRadius:12}}>
   <div className={shelf.grid} style={{gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,195px),1fr))"}}>
    {cards.map(({row:book,price,url:art},idx)=>
     <article key={book.id} className={shelf.card} style={{minWidth:0,overflowWrap:"anywhere",outline:idx===0?"2px solid #ce9739":"none",background:"var(--card)",borderRadius:10}}>
      {art?<img alt={book.title+" taslak kapağı"} src={art} style={{width:150,maxWidth:"100%",height:204,objectFit:"contain",margin:"0 auto 18px"}}/>:<Cover {...book}/>}
      <small>{idx===0?(showDraft?"Taslak · ":"Mevcut · "):""}{languageNames[book.language]||book.language}</small>
      <h2>{book.title}</h2><p>{book.author}</p>
      <strong style={{marginTop:"auto"}}>{price===null?"Fiyatı kontrol edin":price?priceText(price):"Ücretsiz"}</strong>
     </article>)}
   </div>
  </div>
 </details>
}

function Draft({member,row,rows,dirty,change,busy,lock}){
 const [input,price]=useState(asPrice(row.price_kurus)),[file,cover]=useState(null);
 const [url,preview]=useState(""),[message,tell]=useState("");
 const [version,mark]=useState(null),[conflict,stale]=useState(false);
 const value=amount(row,input);
 const [loaded,ready]=useState(false);
 useEffect(()=>{
   if(!loaded||busy||conflict)return;
   let generation=0;
   async function check(){
     const current=++generation;
     try{
       const changed=await draftChanged(member,row,version);
       if(changed&&generation===current){stale(true);tell("")}
     }catch{if(generation===current)tell("Taslak sürümü doğrulanamadı. Formdaki değişiklikleriniz korunuyor.")}
   }
   const stop=watchCatalog(check);
   check();
   return ()=>{generation++;stop()};
 },[member,row,version,loaded,busy,conflict]);
 useEffect(()=>{
   let live=true;
   lock(true);
   catalogDraft(member,row).then(saved=>{
     if(!live||!saved)return;
     price(asPrice(saved.price));cover(saved.file);mark(saved.version);tell("Yerel taslak açıldı.");
   }).catch(()=>{if(live)tell("Taslak okunamadı.")}).finally(()=>{if(live){ready(true);lock(false)}});
   return ()=>{live=false};
 },[member,row,lock]);
 useEffect(()=>{
   if(!file){preview("");return}
   const object=URL.createObjectURL(file);
   preview(object);
   return ()=>URL.revokeObjectURL(object);
 },[file]);
 async function choose(e){
   const candidate=e.target.files[0];e.target.value="";
   if(!candidate)return;
   lock(true);
   try{
     checkDraft(row,{price:0,file:candidate});
     const bitmap=await createImageBitmap(candidate);bitmap.close();
     cover(candidate);change(true);tell("");
   }catch{tell("Görsel açılamadı. JPEG, PNG veya WebP dosyası seçin.")}
   finally{lock(false)}
 }
 async function refresh(){
   if(dirty&&!confirm("Formdaki kaydedilmemiş değişikliklerden vazgeçip güncel taslağı açmak istiyor musunuz?"))return;
   lock(true);
   try{
     const latest=await catalogDraft(member,row);
     price(asPrice(latest?.price??row.price_kurus));cover(latest?.file??null);
     mark(latest?.version??null);stale(false);change(false);
     tell(latest?"Güncel taslak açıldı.":"Taslak silinmiş. Katalog bilgileri gösteriliyor.");
   }catch{tell("Taslak okunamadı. Formdaki değişiklikleriniz korunuyor.")}
   finally{lock(false)}
 }
 async function save(remove){
   if(remove&&!confirm("Bu baskıya ait yerel taslak silinsin mi?"))return;
   lock(true);
   try{
     const saved=await catalogDraft(member,row,remove?null:{price:value,file},version);
     if(remove){price(asPrice(row.price_kurus));cover(null)}
     mark(saved?.version??null);change(false);tell(remove?"Yerel taslak silindi.":"Taslak bu tarayıcıya kaydedildi.");
   }catch(err){
     if(err.message==="draft-conflict"){
       stale(true);tell("");
     }else tell("İşlem tamamlanamadı. Tarayıcı depolamasını kontrol edin.");
   }
   finally{lock(false)}
 }
 return <div style={{display:"flex",flexWrap:"wrap",gap:24,marginTop:22}}>
   <div style={{width:182,textAlign:"center"}}>
     {url?<img alt="Yeni kapak önizlemesi" src={url} style={{width:150,height:204,objectFit:"contain"}}/>:<Cover {...row}/>}
     <div>{value===null?"Fiyatı kontrol edin":value?priceText(value):"Ücretsiz"}</div>
   </div>
   <fieldset disabled={busy} style={{border:0,padding:0,flex:"1 1 270px",minWidth:0}}>
     <h3>{row.title} · {languageNames[row.language]||row.language}</h3>
     <p>Baskı kodu <strong style={{overflowWrap:"anywhere"}}>{row.id}</strong></p>
     <p>{row.author} · {row.sample?"Popüler Kitaplar · Örnek":row.is_original?"Özgün baskı":"Çeviri"} · Mevcut fiyat {row.price_kurus?priceText(row.price_kurus):"Ücretsiz"}</p>
     <label>Fiyat (₺) <input style={field} inputMode="decimal" disabled={!editablePrice(row)} value={input} onChange={e=>{price(e.target.value);change(true);tell("")}}/></label>
     <p>{editablePrice(row)?"Ücretsiz sunmak için 0 yazın.":row.is_original?"Özgün klasikler ücretsiz kalır.":"Ücretli çeviriler için korumalı baskı dosyası gerekir."}</p>
     <label>Kapak · JPEG, PNG, WebP <input type="file" style={{maxWidth:"100%"}} accept="image/jpeg,image/png,image/webp" onChange={choose}/></label>
     {file&&<button style={field} onClick={()=>{cover(null);change(true);tell("")}}>Katalog kapağına dön</button>}
     <p><button style={button} disabled={conflict||!dirty||value===null} onClick={()=>save(false)}>Taslağı kaydet</button>{" "}
     {version&&!conflict&&<button style={field} onClick={()=>save(true)}>Taslağı sil</button>}</p>
     <div role="status">{message}</div>
     {conflict&&<div role="alert" style={{padding:12,borderLeft:"4px solid #966217",background:"#ffedc7"}}>
       <p>Bu taslak başka bir sekmede değişti veya silindi. Formdaki bilgileriniz korunuyor. Kaydetmek için önce güncel durumu yükleyin.</p>
       <button type="button" style={field} onClick={refresh}>Güncel durumu yükle</button>
     </div>}
   </fieldset>
   <ShelfPreview rows={rows} row={row} value={value} url={url}/>
 </div>
}
export default function CatalogAdmin(){
 const {userId,isLoaded}=useAuth();
 const [busy,lock]=useState(false);
 const [index,updateIndex]=useState(null);
 const [result,set]=useState(null),[id,pick]=useState(""),[dirty,change]=useState(false);
 useEffect(()=>{
   if(!userId)return;
   const controller=new AbortController();
   fetch("/api/admin/catalog",{cache:"no-store",signal:controller.signal}).then(async res=>{
     const data=await res.json();
     if(!res.ok||data.member!==userId)throw Error();
     if(!controller.signal.aborted){set({member:userId,rows:catalogRows(data.editions,books,samples)});pick("");change(false)}
   }).catch(()=>{if(!controller.signal.aborted)set({member:userId,error:true})});
   return ()=>controller.abort();
 },[userId]);
 useEffect(()=>{
   if(!userId||result?.member!==userId||!result.rows||busy)return;
   let revision=0;
   async function refreshIndex(){
     const request=++revision;
     try{
       const ids=await savedCatalogIds(userId,result.rows);
       if(request===revision)updateIndex({result,ids});
     }catch{if(request===revision)updateIndex({result,error:true})}
   }
   refreshIndex();
   const stop=watchCatalog(refreshIndex);
   return ()=>{revision++;stop()};
 },[userId,result,busy]);
 if(!isLoaded||!userId||result?.member!==userId)return <p>{isLoaded&&!userId?"Yönetici girişi gerekli.":"Baskılar yükleniyor…"}</p>;
 if(result.error)return <p>Yönetici önizlemesi açılamadı. Yetkinizi ve bağlantınızı kontrol edin.</p>;
 const saved=index?.result===result?index:null;
 function chooseEdition(next){
   if(!next||next===row?.id)return;
   if(dirty&&!confirm("Kaydedilmemiş değişikliklerden vazgeçilsin mi?"))return;
   pick(next);change(false);
 }
 const row=result.rows.find(r=>r.id===id)||result.rows[0];
 return <section style={{padding:20,borderRadius:14,background:"#fff8e9",color:"#113547"}}>
   <h2>Kapak ve fiyat taslakları</h2>
   <p>Bu tarayıcıdaki taslaklar yalnızca önizleme içindir. Katalog ve satış fiyatları değişmez.</p>
   {saved?.error&&<p role="status">Yerel taslak listesi okunamadı.</p>}
   {saved?.ids&&<div style={{marginBottom:14}}>
     <label>Kayıtlı taslaklar ({saved.ids.size}){" "}
       <select value="" disabled={busy||!saved.ids.size} style={field} onChange={e=>chooseEdition(e.target.value)}>
         <option value="">{saved.ids.size?"Taslağa git":"Henüz kayıtlı taslak yok"}</option>
         {result.rows.filter(r=>saved.ids.has(r.id)).map(r=><option key={r.id} value={r.id}>{adminEditionLabel(r,languageNames)}</option>)}
       </select>
     </label>
   </div>}
   <label>Baskı <select disabled={busy} style={field} value={row?.id} onChange={e=>chooseEdition(e.target.value)}>
     {[false,true].map(sample=><optgroup key={String(sample)} label={sample?"Popüler Kitaplar · Örnek":"Klasikler"}>
       {result.rows.filter(r=>!!r.sample===sample).map(r=><option key={r.id} value={r.id}>{saved?.ids?.has(r.id)?"★ Taslak · ":""}{adminEditionLabel(r,languageNames)}</option>)}
     </optgroup>)}
   </select></label>
   {row&&<Draft key={JSON.stringify([userId,row.id])} busy={busy} lock={lock} member={userId} rows={result.rows} row={row} dirty={dirty} change={change}/>}
 </section>
}
