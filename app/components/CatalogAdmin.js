"use client";
import {useEffect,useState} from "react";
import {useAuth} from "@clerk/nextjs";
import books from "../lib/klasikler.json";
import samples from "../lib/popularSamples.json";
import {languageNames,priceText} from "../lib/classicLabels";
import {catalogRows,editablePrice,amount,catalogDraft,checkDraft} from "../lib/catalogDraft.mjs";
import {Cover} from "./IllustratedCatalog";

const field={padding:10,maxWidth:"100%",borderRadius:8,color:"#0f3641",background:"#fff",border:"1px solid #9fafa9"};
const button={...field,background:"#145553",color:"white",cursor:"pointer"};
const asPrice=n=>(n/100).toFixed(2).replace(".",",");

function Draft({member,row,dirty,change}){
 const [input,price]=useState(asPrice(row.price_kurus)),[file,cover]=useState(null);
 const [url,preview]=useState(""),[busy,lock]=useState(true),[message,tell]=useState("");
 const [stored,mark]=useState(false);
 const value=amount(row,input);
 useEffect(()=>{
   let live=true;
   catalogDraft(member,row).then(saved=>{
     if(!live||!saved)return;
     price(asPrice(saved.price));cover(saved.file);mark(true);tell("Yerel taslak açıldı.");
   }).catch(()=>{if(live)tell("Taslak okunamadı.")}).finally(()=>{if(live)lock(false)});
   return ()=>{live=false};
 },[member,row]);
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
 async function save(remove){
   if(remove&&!confirm("Bu baskıya ait yerel taslak silinsin mi?"))return;
   lock(true);
   try{
     await catalogDraft(member,row,remove?null:{price:value,file});
     if(remove){price(asPrice(row.price_kurus));cover(null)}
     mark(!remove);change(false);tell(remove?"Yerel taslak silindi.":"Taslak bu tarayıcıya kaydedildi.");
   }catch{tell("Taslak kaydedilemedi. Tarayıcı depolamasını kontrol edin.")}
   finally{lock(false)}
 }
 return <div style={{display:"flex",flexWrap:"wrap",gap:24,marginTop:22}}>
   <div style={{width:182,textAlign:"center"}}>
     {url?<img alt="Yeni kapak önizlemesi" src={url} style={{width:150,height:204,objectFit:"contain"}}/>:<Cover {...row}/>}
     <div>{value===null?"Fiyatı kontrol edin":value?priceText(value):"Ücretsiz"}</div>
   </div>
   <fieldset disabled={busy} style={{border:0,padding:0,flex:"1 1 270px",minWidth:0}}>
     <h3>{row.title} · {languageNames[row.language]||row.language}</h3>
     <p>{row.author} · {row.sample?"Popüler Kitaplar · Örnek":row.is_original?"Özgün baskı":"Çeviri"} · Mevcut fiyat {row.price_kurus?priceText(row.price_kurus):"Ücretsiz"}</p>
     <label>Fiyat (₺) <input style={field} inputMode="decimal" disabled={!editablePrice(row)} value={input} onChange={e=>{price(e.target.value);change(true);tell("")}}/></label>
     <p>{editablePrice(row)?"Ücretsiz sunmak için 0 yazın.":row.is_original?"Özgün klasikler ücretsiz kalır.":"Ücretli çeviriler için korumalı baskı dosyası gerekir."}</p>
     <label>Kapak · JPEG, PNG, WebP <input type="file" style={{maxWidth:"100%"}} accept="image/jpeg,image/png,image/webp" onChange={choose}/></label>
     {file&&<button style={field} onClick={()=>{cover(null);change(true);tell("")}}>Katalog kapağına dön</button>}
     <p><button style={button} disabled={!dirty||value===null} onClick={()=>save(false)}>Taslağı kaydet</button>{" "}
     {stored&&<button style={field} onClick={()=>save(true)}>Taslağı sil</button>}</p>
     <div role="status">{message}</div>
   </fieldset>
 </div>
}
export default function CatalogAdmin(){
 const {userId,isLoaded}=useAuth();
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
 if(!isLoaded||!userId||result?.member!==userId)return <p>{isLoaded&&!userId?"Yönetici girişi gerekli.":"Baskılar yükleniyor…"}</p>;
 if(result.error)return <p>Yönetici önizlemesi açılamadı. Yetkinizi ve bağlantınızı kontrol edin.</p>;
 const row=result.rows.find(r=>r.id===id)||result.rows[0];
 return <section style={{padding:20,borderRadius:14,background:"#fff8e9",color:"#113547"}}>
   <h2>Kapak ve fiyat taslakları</h2>
   <p>Bu tarayıcıdaki taslaklar yalnızca önizleme içindir. Katalog ve satış fiyatları değişmez.</p>
   <label>Baskı <select style={field} value={row?.id} onChange={e=>{
     if(dirty&&!confirm("Kaydedilmemiş değişikliklerden vazgeçilsin mi?"))return;
     pick(e.target.value);change(false);
   }}>
     {[false,true].map(sample=><optgroup key={String(sample)} label={sample?"Popüler Kitaplar · Örnek":"Klasikler"}>
       {result.rows.filter(r=>!!r.sample===sample).map(r=><option key={r.id} value={r.id}>{r.title} · {languageNames[r.language]||r.language} · {r.author}</option>)}
     </optgroup>)}
   </select></label>
   {row&&<Draft key={JSON.stringify([userId,row.id])} member={userId} row={row} dirty={dirty} change={change}/>}
 </section>
}
