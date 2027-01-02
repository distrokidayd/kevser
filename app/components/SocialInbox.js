"use client";
import {useParams} from "next/navigation";
import ReaderMessages from "./ReaderMessages";
import {workUrl} from "../lib/classicLabels";
import {useEffect,useState} from "react";
import {socialTabs,trialRows,trialKey,pageSize} from "../lib/socialInbox.mjs";

export default function SocialInbox({member,trial,sessionId}){
 const {lang}=useParams();
 const [tab,choose]=useState(trial?"following":"received"),[page,go]=useState(0);
 const [list,setList]=useState(null),[version,reload]=useState(0);
 const [busy,lock]=useState(false),[message,tell]=useState("");
 async function call(data,signal){
   const res=await fetch("/api/reader-relations",{method:"POST",signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({...data,member})});
   if(!res.ok)throw Error();
   const value=await res.json();
   if(data.operation==="list"&&value.viewer!==member)throw Error();
   return value;
 }
 useEffect(()=>{
   function clear(){setList(null);tell("")}
   function restore(event){if(event.persisted){clear();reload(n=>n+1)}}
   window.addEventListener("pagehide",clear);
   window.addEventListener("pageshow",restore);
   return ()=>{
     window.removeEventListener("pagehide",clear);
     window.removeEventListener("pageshow",restore);
   };
 },[]);
 useEffect(()=>{
   const ctrl=new AbortController();
   async function read(){
     try{
       let value;
       if(trial){
         const all=trialRows(sessionStorage,member,tab);
         value={rows:all.slice(page*pageSize,(page+1)*pageSize),more:all.length>(page+1)*pageSize};
       }else value=await call({operation:"list",tab,page},ctrl.signal);
       if(ctrl.signal.aborted)return;
       if(page&&!value.rows.length)go(page-1);
       else setList(value);
     }catch{if(!ctrl.signal.aborted)setList({error:true})}
   }
   setList(null);read();
   return ()=>ctrl.abort();
 },[member,tab,page,trial,version]);
 async function change({kind,target},operation){
   lock(true);tell("");
   try{
     if(trial){
       const key=trialKey(member,kind,target);
       const data=JSON.parse(sessionStorage.getItem(key));
       if(operation==="unfollow")data.following=false;
       if(operation==="cancel")data.relation="none";
       sessionStorage.setItem(key,JSON.stringify(data));
     }else{
       const result=await call({operation,target,kind});
       if(operation==="accept"&&result.relation!=="friend")throw Error();
     }
     tell(({accept:"Arkadaşlık isteği kabul edildi.",decline:"İstek reddedildi.",cancel:"İstek geri alındı.",unfollow:"Takipten çıkıldı."})[operation]);
   }catch{tell("İşlem doğrulanamadı. Güncel listeyi kontrol edin.")}
   finally{setList(null);reload(n=>n+1);lock(false)}
 }
 const button=(label,run,active=false)=><button type="button" disabled={busy} onClick={run}
   style={{background:active?"#efc475":"#125653",color:active?"#102838":"white",border:0,borderRadius:7,padding:"9px 12px",margin:"3px",cursor:"pointer"}}>{label}</button>;
 return <section style={{background:"#fff9ed",color:"#102838",borderRadius:15,padding:18,marginBottom:18}}>
   <h2>Arkadaşlık ve takip</h2>
   {trial&&<p>Deneme · Yalnız bu sekmedeki seçimleriniz görünür. Kimseye istek gönderilmez.</p>}
   {Object.entries(socialTabs).filter(([key])=>!trial||!["received","friends"].includes(key)).map(([key,label])=>
     <span key={key}>{button(label,()=>{setList(null);choose(key);go(0);tell("");reload(n=>n+1)},key===tab)}</span>)}
   <div role="status">{message}</div>
   {!list?<p>Yükleniyor…</p>:list.error?<p>Liste alınamadı. {button("Yeniden dene",()=>reload(n=>n+1))}</p>:<>
     {list.updatesUnavailable&&<p>Yeni kitaplar şu anda kontrol edilemiyor. {button("Tekrar dene",()=>reload(n=>n+1))}</p>}
     {!list.rows.length&&<p>Bu listede henüz kimse yok.</p>}
     {list.rows.map(row=><div key={JSON.stringify([row.kind,row.target])}
       style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:6,borderTop:"1px solid #dfd0af",paddingBlock:10,marginTop:8}}>
       <span style={{flex:"1 1 160px",overflowWrap:"anywhere"}}><b>{row.name}</b> · {row.kind==="author"?"Eser yazarı":"Üye"}</span>
       {!trial&&row.kind==="member"&&row.handle&&<a href={"/@"+encodeURIComponent(row.handle)}
         style={{color:"#125653",textDecoration:"underline"}}>@{row.handle} · Sayfasına git →</a>}
       {tab==="friends"?(!trial&&sessionId&&list.messages===true&&row.kind==="member"&&
         <ReaderMessages userId={member} sessionId={sessionId} name={row.name} peer={row.target}/>):
         tab==="received"?<>{button("Kabul et",()=>change(row,"accept"))}{button("Reddet",()=>change(row,"decline"))}</>:
         tab==="sent"?button("İsteği geri al",()=>change(row,"cancel")):button("Takipten çık",()=>change(row,"unfollow"))}
       {!!row.updates?.length&&<div style={{flexBasis:"100%"}}>
         <strong>Takipten sonra kataloğa eklendi</strong>
         <ul>{row.updates.map(book=><li key={book.id}>
           <a style={{color:"#125653",textDecoration:"underline"}} href={workUrl(lang||"tr",book.id,book.language)}>{book.title} · {book.language.toUpperCase()}</a>
           {" · "}{new Date(book.date).toLocaleDateString("tr-TR")}
         </li>)}</ul>
       </div>}
     </div>)}
     {page>0&&button("← Önceki",()=>{setList(null);go(page-1)})}
     {list.more&&button("Sonraki →",()=>{setList(null);go(page+1)})}
   </>}
 </section>
}
