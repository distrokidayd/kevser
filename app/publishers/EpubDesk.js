"use client";
import {useEffect,useRef,useState} from "react";
import {saveStudioDraft,readStudioDraft,deleteStudioDraft,studioIndex} from "../lib/studioDrafts.mjs";
import s from "./studio.module.css";

export default function EpubDesk({member,request,choose,dirtyRef}){
 const [book,setBook]=useState(null),[title,setTitle]=useState(""),[index,setIndex]=useState(0),[blocks,setBlocks]=useState([]),[page,setPage]=useState(0),[selected,setSelected]=useState(null),[values,setValues]=useState([]),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[revision,update]=useState(0);
 const loader=useRef(0),section=useRef(0);
 const [edition,identify]=useState(""),[list,show]=useState([]),[refresh,reload]=useState(0);
 const opened=useRef(null);
 const [listError,failed]=useState(false);
 useEffect(()=>{
   let active=true;
   studioIndex(member).then(rows=>{if(active){show(rows);failed(false)}}).catch(()=>{if(active)failed(true)});
   return ()=>{active=false};
 },[member,refresh]);
 useEffect(()=>()=>{loader.current++;section.current++;dirtyRef.current=false},[dirtyRef]);
 async function save(){
   const serial=loader.current;
   setBusy(true);
   try{
     const blob=await book.output(title);
     if(serial!==loader.current)return;
     const saved=await saveStudioDraft(member,{edition,title,filename:book.filename,chapter:index,page},blob);
     if(serial!==loader.current)return;
     opened.current=saved.version;dirtyRef.current=false;reload(n=>n+1);setMessage("Yeni sürüm bu tarayıcıda saklandı. Özgün dosya korunuyor.");
   }catch{if(serial===loader.current)setMessage("Taslak kaydedilemedi. Kitap adını ve depolama alanını kontrol edin veya EPUB kopyasını indirin.")}
   finally{if(serial===loader.current)setBusy(false)}
 }
 async function remove(row){
   if(!confirm("Yalnızca seçilen yerel EPUB sürümü silinsin mi?"))return;
   try{await deleteStudioDraft(member,row);if(opened.current===row.version)dirtyRef.current=true;reload(n=>n+1);setMessage("Seçilen sürüm silindi.")}
   catch{setMessage("Sürüm silinemedi.")}
 }
 async function load(filePromise){
   const serial=++loader.current;section.current++;setBusy(true);setMessage("Kitap açılıyor…");
   try{const {openEpub}=await import("../lib/studioEpub");const {file,meta}=await filePromise();
     const next=await openEpub(file);
     const chapter=Math.min(meta?.chapter||0,next.chapters.length-1);
     const content=await next.chapter(chapter);
     if(serial!==loader.current)return;
     opened.current=meta?.version;
     identify(meta?.edition||(request.record?request.record.id+"-"+request.record.language:"file-"+crypto.randomUUID()));
     setBook(next);setTitle(next.title);setIndex(chapter);setBlocks(content);setPage(Math.min(meta?.page||0,Math.max(0,Math.ceil(content.length/24)-1)));setSelected(null);dirtyRef.current=false;setMessage("");
   }catch(e){if(serial===loader.current)setMessage(e.message||"EPUB açılamadı.")}
   finally{if(serial===loader.current)setBusy(false)}
 }
 useEffect(()=>{if(request)load(async()=>{
   if(request.draft)return readStudioDraft(member,request.draft);
   if(request.file)return {file:request.file};
   const res=await fetch("/eserler/"+request.record.id+".epub");if(!res.ok)throw Error("Katalog dosyası açılamadı.");
   return {file:new File([await res.blob()],request.record.id+".epub")}
 })},[request]);
 useEffect(()=>{const guard=e=>{if(dirtyRef.current){e.preventDefault();e.returnValue=""}};window.addEventListener("beforeunload",guard);return()=>window.removeEventListener("beforeunload",guard)},[dirtyRef]);
 async function go(n){const seq=++section.current;try{const next=await book.chapter(n);if(seq!==section.current)return;setBlocks(next);setIndex(n);setPage(0);setSelected(null)}catch(e){setMessage(e.message)}}
 function select(i){setSelected(i);setValues(blocks[i].parts.map(p=>p.value))}
 function apply(){blocks[selected].parts.forEach((p,i)=>p.set(values[i]));dirtyRef.current=true;setSelected(null);update(revision+1);setMessage("Düzeltme baskı kopyasına işlendi.")}
 async function download(){const serial=loader.current;try{setBusy(true);const blob=await book.output(title);if(serial!==loader.current)return;const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=book.filename.replace(/\.epub$/i,"")+"-duzenlenmis.epub";a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);dirtyRef.current=false;setMessage("Düzenlenmiş EPUB indirildi.")}catch(e){if(serial===loader.current)setMessage(e.message)}finally{if(serial===loader.current)setBusy(false)}}
 return <section className={s.panel}><div className={s.row}><h2>EPUB çalışma masası</h2><label className={s.secondary}>Dosya aç<input type="file" accept=".epub,application/epub+zip" className={s.file} disabled={busy||selected!==null} onChange={e=>{const file=e.target.files[0];e.target.value="";if(file)choose({file})}}/></label></div>
 {member&&<details><summary>Bu tarayıcıdaki EPUB taslaklarım ({list.length})</summary>
   <p>Her kayıt ayrı bir kopyadır. Tarayıcı verilerini temizlemeden önce saklamak istediğiniz sürümleri indirin.</p>
   {listError&&<button onClick={()=>reload(n=>n+1)}>Listeyi yeniden yükle</button>}
   {list.map(row=><div className={s.row} key={row.version}>
     <span style={{overflowWrap:"anywhere"}}><b>{row.title}</b> · {row.edition.startsWith("file-")?row.filename:row.edition} · Bölüm {row.chapter+1} · {new Date(row.time).toLocaleString("tr-TR")}</span>
     <button disabled={busy||selected!==null} onClick={()=>choose({draft:row})}>Sürümü aç</button>
     <button disabled={busy} onClick={()=>remove(row)}>Sürümü sil</button>
   </div>)}
 </details>}
 {message&&<p role="status">{message}</p>}
 {!book?<p>Katalogdan bir eser seçebilir veya bilgisayarından EPUB açabilirsin. Özgün dosya korunur. Giriş yaptıysan ayrıca bu tarayıcıda sürüm saklayabilirsin.</p>:<>
 <label>Kitap adı<input value={title} disabled={busy} onChange={e=>{setTitle(e.target.value);dirtyRef.current=true}}/></label>
 <div className={s.controls}><label>Bölüm<select value={index} disabled={busy||selected!==null} onChange={e=>go(+e.target.value)}>{book.chapters.map((c,i)=><option key={i} value={i}>{i+1} · {c.label}</option>)}</select></label><button className={s.primary} disabled={busy||selected!==null} onClick={download}>EPUB kopyasını indir</button></div>
 {member&&<button className={s.secondary} disabled={!title.trim()||busy||selected!==null} onClick={save}>Yeni sürüm kaydet</button>}
 <div className={s.paper}><p className={s.kicker}>{book.chapters[index].label}</p>
 {!blocks.length&&<p>Bu sayfada düzenlenebilir metin yok.</p>}
 {blocks.slice(page*24,page*24+24).map((b,j)=>{const i=page*24+j;return selected===i?<div key={i}>{values.map((v,k)=><label key={k}>Metin{values.length>1?" · "+(k+1):""}<textarea value={v} onChange={e=>{const text=e.target.value;dirtyRef.current=true;setValues(prev=>prev.map((old,n)=>n===k?text:old))}}/></label>)}<button onClick={apply}>Düzeltmeyi uygula</button> <button onClick={()=>setSelected(null)}>Vazgeç</button></div>:<button className={b.heading?s.headingLine:s.line} key={i} disabled={busy||selected!==null} title="Metni düzenle" onClick={()=>select(i)}>{b.parts.map(p=>p.value).join("")}</button>})}</div>
 {blocks.length>24&&<div className={s.row}><button disabled={!page||selected!==null} onClick={()=>setPage(page-1)}>← Önceki metinler</button><span>{page+1} / {Math.ceil(blocks.length/24)}</span><button disabled={(page+1)*24>=blocks.length||selected!==null} onClick={()=>setPage(page+1)}>Sonraki metinler →</button></div>}
 </>}</section>
}
