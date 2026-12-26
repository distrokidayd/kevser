"use client";
import {useEffect,useState} from "react";
import {useAuth} from "@clerk/nextjs";
import books from "../lib/klasikler.json";
import samples from "../lib/popularSamples.json";
import {languageNames,priceText} from "../lib/classicLabels";
import shelf from "./illustrated.module.css";
import {editionSearchPage,protectCatalogDraft,catalogBackup,restoreCatalogBackup,draftShelfPage,savedCard,watchCatalog,draftChanged,savedCatalogIds,previewShelf,adminEditionLabel,catalogRows,editablePrice,amount,catalogDraft,checkDraft} from "../lib/catalogDraft.mjs";
import {Cover} from "./IllustratedCatalog";

const field={padding:10,maxWidth:"100%",borderRadius:8,color:"#0f3641",background:"#fff",border:"1px solid #9fafa9"};
const button={...field,background:"#145553",color:"white",cursor:"pointer"};
const asPrice=n=>(n/100).toFixed(2).replace(".",",");

function SavedCard({row,member,ids,busy,choose}){
 const [snapshot,set]=useState(null);
 const [original,showOriginal]=useState(false);
 useEffect(()=>{
   let active=true,url;
   savedCard(member,row).then(data=>{
     if(!active)return;
     if(data?.file)url=URL.createObjectURL(data.file);
     set({ids,data,url});
   });
   return ()=>{active=false;if(url)URL.revokeObjectURL(url)};
 },[member,row,ids]);
 if(snapshot?.ids!==ids)return <p role="status">Taslak yükleniyor…</p>;
 if(!snapshot.data)return <p>{row.title} · Taslak okunamadı.</p>;
 const price=original?row.price_kurus:snapshot.data.price;
 const label=n=>!Number.isSafeInteger(n)||n<0?"Fiyatı kontrol edin":n===0?"Ücretsiz":priceText(n);
 return <article className={`${shelf.card} ${row.sample?shelf.day:shelf.night}`} style={{minWidth:0,overflowWrap:"anywhere",background:"var(--card)",color:"var(--text)"}}>
   <small>{row.sample?"Popüler · Örnek":row.is_original?"Klasik · Özgün":"Klasik · Çeviri"} · {row.id}</small>
   {!original&&snapshot.url?<img src={snapshot.url} alt={row.title+" taslak kapağı"}
     style={{width:150,maxWidth:"100%",height:204,objectFit:"contain",margin:"0 auto 18px"}}/>:<Cover {...row}/>}
   <small>{languageNames[row.language]||row.language} · {original?"Mevcut":"Taslak"}</small>
   <h3>{row.title}</h3><p>{row.author}</p>
   <strong style={{marginTop:"auto"}}>{label(price)}</strong>
   <small>{snapshot.url?"Yeni kapak":"Mevcut kapak"} · {row.price_kurus===snapshot.data.price?"Fiyat aynı":label(row.price_kurus)+" → "+label(snapshot.data.price)}</small>
   <button type="button" style={field} onClick={()=>showOriginal(!original)}>{original?"Taslağı göster":"Mevcut hâlini göster"}</button>
   <button type="button" style={button} disabled={busy} onClick={()=>choose(row.id)}>Baskıyı düzenle</button>
 </article>;
}

function SavedShelf({member,rows,ids,busy,choose}){
 const [open,toggle]=useState(false);
 const [group,pickGroup]=useState("all");
 const [query,search]=useState("");
 const [index,move]=useState(0);
 const result=draftShelfPage(rows,ids,group,index,query,languageNames);
 return <details style={{marginBlock:16}} onToggle={e=>toggle(e.currentTarget.open)}>
   <summary style={{cursor:"pointer"}}>Kayıtlı taslakları rafta karşılaştır</summary>
   {open&&<>
    <p>Bu rafta yalnızca kaydettiğiniz kapaklar ve fiyatlar gösterilir. Her kartı mevcut baskıyla karşılaştırabilirsiniz.</p>
    <label style={{display:"block",marginBottom:12}}>Taslaklarda ara{" "}<input type="search" style={field} value={query} placeholder="Kitap, yazar, dil veya baskı kodu" onChange={e=>{search(e.target.value);move(0)}}/></label>
    {[["all","Tüm taslaklar"],["classic","Klasikler"],["popular","Popüler Kitaplar"]].map(([id,label])=>
     <button type="button" key={id} aria-pressed={id===group} style={id===group?button:field}
      onClick={()=>{pickGroup(id);move(0)}}>{label}</button>)}
    <p role="status">{result.total?result.total+" taslak · Sayfa "+(result.page+1)+" / "+result.pages:query.trim()?"Aramanıza uygun taslak bulunamadı.":"Bu bölümde kayıtlı taslak yok."}</p>
    <div className={group==="popular"?shelf.day:shelf.night} style={{background:"var(--bg)",color:"var(--text)",borderRadius:12}}>
     <div className={shelf.grid} style={{gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,210px),1fr))"}}>
      {result.rows.map(row=><SavedCard key={row.id} {...{row,member,ids,busy,choose}}/>)}
     </div>
    </div>
    {result.pages>1&&<>
     <button type="button" style={field} disabled={!result.page} onClick={()=>move(result.page-1)}>← Önceki</button>
     <button type="button" style={field} disabled={result.page+1>=result.pages} onClick={()=>move(result.page+1)}>Sonraki →</button>
    </>}
   </>}
 </details>;
}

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

function BackupPreview({row,data,value,apply,cancel,conflict}){
 const [image,setImage]=useState(null);
 useEffect(()=>{
   if(!data.file)return;
   const url=URL.createObjectURL(data.file);
   setImage({file:data.file,url});
   return ()=>URL.revokeObjectURL(url);
 },[data.file]);
 const label=n=>n===null?"Geçersiz":n===0?"Ücretsiz":priceText(n);
 return <section aria-label="Yedek önizlemesi" style={{marginBlock:12,padding:14,border:"1px solid #92816a",borderRadius:10}}>
   <strong>{row.title} · Yedek önizlemesi</strong>
   <p>Formdaki fiyat · {label(value)}<br/>Yedekteki fiyat · {label(data.price)}</p>
   {data.file?image?.file===data.file&&<img src={image.url} alt="Yedekteki kapak" style={{width:125,height:175,objectFit:"contain"}}/>:<Cover {...row}/>}
   <p>{data.file?"Yedekteki özel kapak kullanılacak.":"Yedekte özel kapak yok. Katalog kapağı kullanılacak."}</p>
   <button type="button" style={button} disabled={conflict||!!data.file&&image?.file!==data.file} onClick={apply}>Yedeği forma aktar</button>{" "}
   <button type="button" style={field} onClick={cancel}>Vazgeç</button>
 </section>;
}
function Draft({member,row,rows,dirty,change,busy,lock}){
 const [input,price]=useState(asPrice(row.price_kurus)),[file,cover]=useState(null);
 const [url,preview]=useState(""),[message,tell]=useState("");
 const [version,mark]=useState(null),[conflict,stale]=useState(false);
 const value=amount(row,input);
 const [loaded,ready]=useState(false);
 const [backup,stage]=useState(null);
 useEffect(()=>protectCatalogDraft(window,dirty),[dirty]);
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
   if(candidate)await applyCover(candidate);
 }
 async function applyCover(file){
   if(busy)return;
   lock(true);
   try{
     let candidate=file;
     if(!candidate){
       const response=await fetch(row.studioCover,{mode:"same-origin",redirect:"error"});
       if(!response.ok)throw Error();
       candidate=await response.blob();
     }
     checkDraft(row,{price:0,file:candidate});
     const bitmap=await createImageBitmap(candidate);bitmap.close();
     cover(candidate);change(true);tell("");
   }catch{tell("Görsel açılamadı. JPEG, PNG veya WebP dosyası seçin.")}
   finally{lock(false)}
 }
 function downloadBackup(){
   try{
     const backup=catalogBackup(row,{price:value,file});
     const link=document.createElement("a");
     link.download="Kevser-"+String(row.id).replace(/[^a-z0-9_-]/gi,"-")+".kevserkapak";
     link.href=URL.createObjectURL(backup);
     setTimeout(()=>URL.revokeObjectURL(link.href),60000);
     link.click();
     tell("Yedek indirme isteği gönderildi. Tarayıcıdaki kayıt değişmedi.");
   }catch{tell("Yedek oluşturulamadı. Fiyatı ve kapak dosyasını kontrol edin.")}
 }
 async function restore(e){
   const blob=e.target.files?.[0];e.target.value="";
   if(!blob||busy||conflict)return;
   stage(null);tell("");
   lock(true);
   try{
     const data=await restoreCatalogBackup(row,blob);
     if(data.file){
       const bitmap=await createImageBitmap(data.file);
       bitmap.close();
     }
     stage(data);
   }catch(error){tell(error.message==="edition"?"Yedek bu baskıya ait değil. Doğru baskıyı seçin.":"Yedek açılamadı. Formdaki bilgiler korunuyor.")}
   finally{lock(false)}
 }
 function applyBackup(){
   if(!backup||busy||conflict)return;
   if(dirty&&!confirm("Yedek forma aktarılsın mı? Formdaki kaydedilmemiş değişiklikler kaybolacak."))return;
   price(asPrice(backup.price));cover(backup.file);change(true);stage(null);
   tell("Yedek forma alındı. Kontrol ettikten sonra Taslağı kaydet düğmesine basın.");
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
     {row.studioCover&&<details style={{marginBlock:12}}>
       <summary style={{cursor:"pointer"}}>Stüdyodaki EPUB kapağıyla karşılaştır</summary>
       <img src={row.studioCover} alt={row.title+" · EPUB kapağı"} loading="lazy"
         style={{display:"block",width:150,height:204,objectFit:"contain",marginBlock:10}}/>
       <button type="button" style={field} onClick={()=>applyCover(null)}>EPUB kapağını taslakta kullan</button>
       <p>Kapak bu baskının dosyasından alınır. Taslağı kaydedene kadar seçim yalnızca bu formda kalır.</p>
     </details>}
     {file&&<button style={field} onClick={()=>{cover(null);change(true);tell("")}}>Katalog kapağına dön</button>}
     <p><button style={button} disabled={conflict||!dirty||value===null} onClick={()=>save(false)}>Taslağı kaydet</button>{" "}
     {version&&!conflict&&<button style={field} onClick={()=>save(true)}>Taslağı sil</button>}</p>
     <details style={{marginBlock:14}}>
       <summary style={{cursor:"pointer"}}>Kapak ve fiyat yedeği</summary>
       <p>Dosya bu baskının formdaki fiyatını ve seçtiğiniz özel kapağı içerir. Yedeği açmak kayıtlı taslağı değiştirmez.</p>
       <button type="button" style={field} disabled={!loaded||value===null} onClick={downloadBackup}>Yedeği indir</button>{" "}
       <label>Yedeği aç <input type="file" style={{maxWidth:"100%"}} disabled={!loaded||conflict} accept=".kevserkapak" onChange={restore}/></label>
       {backup&&<BackupPreview row={row} data={backup} value={value} conflict={conflict} apply={applyBackup} cancel={()=>stage(null)}/>}
     </details>
     <div role="status">{message}</div>
     {conflict&&<div role="alert" style={{padding:12,borderLeft:"4px solid #966217",background:"#ffedc7"}}>
       <p>Bu taslak başka bir sekmede değişti veya silindi. Formdaki bilgileriniz korunuyor. Kaydetmek için önce güncel durumu yükleyin.</p>
       {dirty&&<button type="button" disabled={value===null} style={button} onClick={downloadBackup}>Formdaki değişiklikleri yedekle</button>}{" "}
       <button type="button" style={field} onClick={refresh}>Güncel durumu yükle</button>
     </div>}
   </fieldset>
   <ShelfPreview rows={rows} row={row} value={value} url={url}/>
 </div>
}
export default function CatalogAdmin(){
 const {userId,isLoaded,sessionId}=useAuth();
 if(!isLoaded)return <p>Oturum kontrol ediliyor…</p>;
 if(!userId||!sessionId)return <p>Yönetici girişi gerekli.</p>;
 return <CatalogSession key={JSON.stringify([userId,sessionId])} userId={userId} sessionId={sessionId}/>;
}

function CatalogSession({userId,sessionId}){
 const [retry,reload]=useState(0);
 const [busy,lock]=useState(false);
 const [index,updateIndex]=useState(null);
 const [lookup,setLookup]=useState("");
 const [searchPage,moveSearch]=useState(0);
 function searchBooks(value){setLookup(value);moveSearch(0)}
 const [result,set]=useState(null),[id,pick]=useState(""),[dirty,change]=useState(false);
 useEffect(()=>{
   if(!userId)return;
   const controller=new AbortController();
   fetch("/api/admin/catalog",{cache:"no-store",signal:controller.signal,headers:{"x-kevser-session":sessionId,"x-kevser-member":userId}}).then(async res=>{
     const data=await res.json();
     if(!res.ok||data.member!==userId)throw Error();
     if(!controller.signal.aborted){set({member:userId,rows:catalogRows(data.editions,books,samples)});pick("");change(false)}
   }).catch(()=>{if(!controller.signal.aborted)set({member:userId,error:true})});
   return ()=>controller.abort();
 },[userId,sessionId,retry]);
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
 if(result?.member!==userId)return <p>Baskılar yükleniyor…</p>;
 if(result.error)return <p>Yönetici önizlemesi açılamadı. Yetkinizi ve bağlantınızı kontrol edin. <button type="button" style={field} onClick={()=>{set(null);reload(n=>n+1)}}>Yeniden dene</button></p>;
 const saved=index?.result===result?index:null;
 function chooseEdition(next){
   if(!next)return;
   if(next===row?.id){searchBooks("");return true}
   if(dirty&&!confirm("Kaydedilmemiş değişikliklerden vazgeçilsin mi?"))return;
   pick(next);change(false);searchBooks("");return true;
 }
 const matches=editionSearchPage(result.rows,lookup,languageNames,searchPage);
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
   {!!saved?.ids?.size&&<SavedShelf key={userId} member={userId} rows={result.rows} ids={saved.ids} busy={busy} choose={next=>{
     if(chooseEdition(next))requestAnimationFrame(()=>document.getElementById("catalog-edition")?.scrollIntoView({block:"center"}));
   }}/>}
   <div style={{marginBlock:16}}>
     <label>Tüm baskılarda ara{" "}
       <input type="search" value={lookup} disabled={busy} style={{...field,width:"min(100%,340px)"}}
         placeholder="Kitap, yazar, dil veya baskı kodu" onChange={e=>searchBooks(e.target.value)}/>
     </label>
     {lookup.trim()&&<>
       <button type="button" style={field} onClick={()=>searchBooks("")}>Temizle</button>
       <p role="status">{matches.total?matches.total+" baskı bulundu."+(matches.pages>1?" Sayfa "+(matches.page+1)+" / "+matches.pages:""):"Eşleşen baskı bulunamadı."}</p>
       <div style={{display:"grid",gap:6}}>
         {matches.rows.map(r=><button type="button" key={r.id} disabled={busy} style={{...(row===r?button:field),textAlign:"left",overflowWrap:"anywhere"}}
           onClick={()=>{if(chooseEdition(r.id))document.getElementById("catalog-edition")?.focus()}}>
           {row===r?"Düzenlenen · ":""}{saved?.ids?.has(r.id)?"★ Taslak · ":""}{adminEditionLabel(r,languageNames)}
         </button>)}
       </div>
       {matches.pages>1&&<nav aria-label="Baskı arama sonuçları" style={{marginTop:10}}>
         <button type="button" style={field} disabled={busy||!matches.page} onClick={()=>moveSearch(matches.page-1)}>← Önceki</button>{" "}
         <button type="button" style={field} disabled={busy||matches.page+1>=matches.pages} onClick={()=>moveSearch(matches.page+1)}>Sonraki →</button>
       </nav>}
     </>}
   </div>
   <label>Baskı <select id="catalog-edition" disabled={busy} style={field} value={row?.id} onChange={e=>chooseEdition(e.target.value)}>
     {[false,true].map(sample=><optgroup key={String(sample)} label={sample?"Popüler Kitaplar · Örnek":"Klasikler"}>
       {result.rows.filter(r=>!!r.sample===sample).map(r=><option key={r.id} value={r.id}>{saved?.ids?.has(r.id)?"★ Taslak · ":""}{adminEditionLabel(r,languageNames)}</option>)}
     </optgroup>)}
   </select></label>
   {row&&<Draft key={JSON.stringify([userId,row.id])} busy={busy} lock={lock} member={userId} rows={result.rows} row={row} dirty={dirty} change={change}/>}
 </section>
}
