"use client";
import {useEffect,useState} from "react";
import {commentDrafts,saveComment,removeComment} from "../lib/commentDrafts.mjs";

export default function CommentDrafts({member,draft,busy,restore}){
 const [rows,list]=useState([]),[notice,tell]=useState(""),[requested,select]=useState("");
 const {edition}=draft;
 function refresh(){
   try{list(commentDrafts(localStorage,member,edition))}
   catch{tell("Bu tarayıcıdaki taslaklar okunamadı.")}
 }
 useEffect(()=>{
   refresh();
   const version=location.hash.match(/^#katki-taslak-([a-f0-9-]{36})$/)?.[1];
   if(version)select(version);
   window.addEventListener("storage",refresh);
   return ()=>window.removeEventListener("storage",refresh);
 },[member,edition]);
 function save(){
   try{
     const version=saveComment(localStorage,member,draft);
     select(version);refresh();tell("Taslak bu tarayıcıya kaydedildi. Yayımlanmadı.");
   }catch{tell("Taslak kaydedilemedi. Metninizi kopyalayarak koruyun.")}
 }
 function open(row){
   if((draft.text||draft.passage)&&!confirm("Düzenleyicideki yazı ve alıntı bu sürümle değiştirilsin mi? Kaydedilmemiş değişiklikler kaybolur."))return;
   restore(row);select(row.version);tell("Taslak düzenleyicide açıldı.");
 }
 function remove(row){
   if(!confirm("Bu taslak sürümü cihazdan silinsin mi?"))return;
   try{removeComment(localStorage,member,edition,row.version);select("");refresh();tell("Sürüm silindi.")}
   catch{tell("Sürüm silinemedi.")}
 }
 const chosen=rows.find(r=>r.version===requested);
 return <section style={{borderBlock:"1px solid #d7cebb",paddingBlock:12,marginBlock:12,overflowWrap:"anywhere"}}>
   <button disabled={busy||(!draft.text.trim()&&!draft.passage)} onClick={save}>Taslağı kaydet</button>
   <p><small>Yalnızca bu tarayıcıda saklanır. Gönderdikten sonra da kayıtlı sürümler kalır. Ortak cihazlarda işiniz bitince silin.</small></p>
   <div role="status">{notice}</div>
   {requested&&!chosen&&<p>İstenen sürüm bu hesap ve baskı için bulunamadı.</p>}
   {rows.length>0&&<details key={requested} open={!!chosen}>
     <summary>Bu baskıdaki taslaklarım ({rows.length})</summary>
     {(chosen?[chosen,...rows.filter(r=>r!==chosen)]:rows).map(r=><div key={r.version} style={{paddingBlock:10}}>
       <strong>{r===chosen?"Seçili · ":""}{r.kind}</strong> · {new Date(r.time).toLocaleString("tr-TR")}
       <p>{r.passage?.section} {r.text.slice(0,100)}{r.text.length>100?"…":""}</p>
       <button disabled={busy} onClick={()=>open(r)}>Düzenleyicide aç</button>{" "}
       <button disabled={busy} onClick={()=>remove(r)}>Sürümü sil</button>
     </div>)}
   </details>}
 </section>
}
