"use client";
import {useEffect,useRef,useState} from "react";
import {priorStudioDraft,localStudioEdition,latestLocalDraft,studioEdition,studioFilename,downloadStudioFile,exportStudioDraft,latestStudioDraft,saveStudioDraft,readStudioDraft,deleteStudioDraft,studioSnapshot} from "../lib/studioDrafts.mjs";
import {paragraphChanged,discardParagraph,hasStudioChanges} from "../lib/studioEdit.mjs";
import {prepareStudioBook} from "../lib/studioOpen.mjs";
import {studioVersions,watchStudioVersions} from "../lib/studioVersions.mjs";
import s from "./studio.module.css";

function BookCover({book}){
 const [preview,setPreview]=useState(null);
 useEffect(()=>{
   let active=true,url;
   book.cover().then(blob=>{
     if(!active||!blob)return;
     url=URL.createObjectURL(blob);
     setPreview({book,url});
   });
   return ()=>{active=false;if(url)URL.revokeObjectURL(url)};
 },[book]);
 if(preview?.book!==book)return null;
 return <figure style={{margin:"12px 0"}}>
   <img src={preview.url} alt={book.title+" kapağı"} width="104" height="148" style={{objectFit:"contain",objectPosition:"left"}} onError={()=>setPreview(null)}/>
   <figcaption>EPUB içindeki kapak</figcaption>
 </figure>;
}

export default function EpubDesk({member,request,choose,dirtyRef}){
 const [book,setBook]=useState(null),[title,setTitle]=useState(""),[index,setIndex]=useState(0),[blocks,setBlocks]=useState([]),[page,setPage]=useState(0),[selected,setSelected]=useState(null),[values,setValues]=useState([]),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[revision,update]=useState(0);
 const jumpTarget=useRef(null),paper=useRef(null);
 useEffect(()=>{
   if(jumpTarget.current!==null){
     paper.current?.querySelector('[data-block="'+jumpTarget.current+'"]')?.focus();
     jumpTarget.current=null;
   }
 },[page]);
 function jumpToBlock(i){
   const target=Math.floor(i/24);
   if(target===page)paper.current?.querySelector('[data-block="'+i+'"]')?.focus();
   else{jumpTarget.current=i;setPage(target)}
 }
 const loader=useRef(0),section=useRef(0);
 const [edition,identify]=useState(""),[list,show]=useState([]),[refresh,reload]=useState(0);
 const [fallback,offerPrevious]=useState(null);
 const [choice,promptSource]=useState(null);
 const savedTitle=useRef(''),opened=useRef(null),applied=useRef(false);
 const [search,setSearch]=useState(""),[scope,setScope]=useState("all"),[limit,setLimit]=useState(10);
 const versions=studioVersions(list,search,scope,edition,limit);
 const [skipped,setSkipped]=useState(0);
 const [listError,failed]=useState(false);
 useEffect(()=>{
   if(!member){show([]);failed(false);return}
   return watchStudioVersions(window,()=>studioSnapshot(member),opened,(rows,missing,count)=>{
     setSkipped(count);show(rows);failed(false);
     if(missing){
       opened.current=null;
       dirtyRef.current=applied.current=true;
       setMessage("Açık sürüm artık kayıtlı değil. Çalışman masada duruyor. Yeni sürüm kaydet veya EPUB kopyasını indir.");
     }
   },()=>failed(true));
 },[member,refresh,dirtyRef]);
 useEffect(()=>()=>{loader.current++;section.current++;dirtyRef.current=false},[dirtyRef]);
 async function save(){
   const serial=loader.current;
   setBusy(true);
   try{
     const blob=await book.output(title);
     if(serial!==loader.current)return;
     const saved=await saveStudioDraft(member,{edition,title,filename:book.filename,chapter:index,page},blob);
     if(serial!==loader.current)return;
     savedTitle.current=title;opened.current=saved.version;dirtyRef.current=applied.current=false;reload(n=>n+1);setMessage("Yeni sürüm bu tarayıcıda saklandı. Özgün dosya korunuyor.");
   }catch(error){if(serial===loader.current)setMessage(error.name==="Error"&&error.message||"Taslak kaydedilemedi. Kitap adını ve depolama alanını kontrol edin veya EPUB kopyasını indirin.")}
   finally{if(serial===loader.current)setBusy(false)}
 }
 async function downloadVersion(row){
   const serial=loader.current;
   setBusy(true);
   try{
     if(await exportStudioDraft(member,row,()=>serial===loader.current))
       setMessage("Sürümün indirilmesi başlatıldı. "+studioFilename(row)+" · "+new Date(row.time).toLocaleString("tr-TR"));
   }catch{
     if(serial===loader.current){
       reload(n=>n+1);
       setMessage("Bu sürüm silinmiş veya okunamıyor. Taslak listesi yenileniyor.");
     }
   }finally{if(serial===loader.current)setBusy(false)}
 }
 async function remove(row){
   if(!confirm(row.title+" · "+new Date(row.time).toLocaleString("tr-TR")+" · Bölüm "+(row.chapter+1)+"\nYalnızca bu yerel EPUB sürümü silinsin mi?"))return;
   try{await deleteStudioDraft(member,row);if(opened.current===row.version)dirtyRef.current=applied.current=true;reload(n=>n+1);setMessage("Seçilen sürüm silindi.")}
   catch{setMessage("Sürüm silinemedi.")}
 }
 async function load(filePromise,checkCatalog=false,localId=null,draft=null){
   offerPrevious(null);
   promptSource(null);
   const serial=++loader.current;section.current++;setBusy(true);setMessage("Kitap açılıyor…");
   try{
     if(checkCatalog&&member&&request.file){
       let row;
       try{
         localId=await localStudioEdition(request.file);
         row=await latestLocalDraft(member,localId);
       }catch{row=false}
       if(serial!==loader.current)return;
       if(row!==null){
         promptSource({row,filename:request.file.name,localId,original:filePromise});
         setMessage("");
         return;
       }
     }
     if(checkCatalog&&member&&request.record){
       let row;
       try{row=await latestStudioDraft(member,request.record)}
       catch{row=false}
       if(serial!==loader.current)return;
       if(row!==null){
         promptSource({row,record:request.record,original:filePromise});
         setMessage("");
         return;
       }
     }
     const {openEpub}=await import("../lib/studioEpub");
     const prepared=await prepareStudioBook({
       source:filePromise,open:openEpub,
       editionFor:()=>localId||(request.record?studioEdition(request.record):"file-"+crypto.randomUUID()),
       isCurrent:()=>serial===loader.current,isDirty:()=>dirtyRef.current,
       confirmSwitch:name=>window.confirm("“"+name+"” açılsın mı? Açık kitaptaki kaydedilmemiş değişiklikler kaybolacak. İptal ederseniz mevcut çalışmanız korunur.")
     });
     if(serial!==loader.current)return;
     if(!prepared){setMessage("Kitap değiştirilmedi. Mevcut çalışmanız korunuyor.");return}
     const {book:next,chapter,blocks:content,edition:nextEdition,page:nextPage,version}=prepared;
     opened.current=version;
     identify(nextEdition);
     savedTitle.current=next.title;setBook(next);setTitle(next.title);setIndex(chapter);setBlocks(content);
     setPage(nextPage);setSelected(null);dirtyRef.current=applied.current=false;setMessage("");
   }catch(e){
     if(serial!==loader.current)return;
     setMessage(e.message||"EPUB açılamadı.");
     if(draft&&member){
       const previous=await priorStudioDraft(member,draft).catch(()=>null);
       if(serial===loader.current)offerPrevious(previous);
     }
   }
   finally{if(serial===loader.current)setBusy(false)}
 }
 useEffect(()=>{if(request)load(async()=>{
   if(request.draft)return readStudioDraft(member,request.draft);
   if(request.file)return {file:request.file};
   const source=request.record.sourceId||request.record.id;
   const res=await fetch("/eserler/"+encodeURIComponent(source)+".epub");if(!res.ok)throw Error("Katalog dosyası açılamadı.");
   return {file:new File([await res.blob()],request.record.id+".epub")}
 },true,null,request.draft)},[request]);
 useEffect(()=>{const guard=e=>{if(dirtyRef.current){e.preventDefault();e.returnValue=""}};window.addEventListener("beforeunload",guard);return()=>window.removeEventListener("beforeunload",guard)},[dirtyRef]);
 async function go(n){const seq=++section.current;setBusy(true);try{const next=await book.chapter(n);if(seq!==section.current)return;setBlocks(next);setIndex(n);setPage(0);setSelected(null)}catch(e){if(seq===section.current)setMessage(e.message)}finally{if(seq===section.current)setBusy(false)}}
 function select(i){setSelected(i);setValues(blocks[i].parts.map(p=>p.value))}
 function cancel(){if(discardParagraph(blocks[selected].parts,values,hasStudioChanges(savedTitle.current,title,applied.current),dirtyRef,question=>window.confirm(question)))setSelected(null)}
 function apply(){if(!paragraphChanged(blocks[selected].parts,values)){setSelected(null);return}blocks[selected].parts.forEach((p,i)=>p.set(values[i]));dirtyRef.current=applied.current=true;setSelected(null);update(revision+1);setMessage("Düzeltme baskı kopyasına işlendi.")}
 async function download(){const serial=loader.current;try{setBusy(true);const blob=await book.output(title);if(serial!==loader.current)return;downloadStudioFile(blob,studioFilename({filename:book.filename,edition}));setMessage("İndirme başlatıldı. Çalışma masasından ayrılmadan önce dosyayı kontrol edin.")}catch(e){if(serial===loader.current)setMessage(e.message)}finally{if(serial===loader.current)setBusy(false)}}
 return <section className={s.panel}><div className={s.row}><h2>EPUB çalışma masası</h2><label className={s.secondary}>Dosya aç<input type="file" accept=".epub,application/epub+zip" className={s.file} disabled={busy||selected!==null} onChange={e=>{const file=e.target.files[0];e.target.value="";if(file)choose({file})}}/></label></div>
 {choice&&<div role="group" aria-label="Kitap sürümünü seç">
   <h3>{choice.record?choice.record.title+" · "+studioEdition(choice.record):choice.filename}</h3>
   {choice.row?<><p>Bu tarayıcıdaki son taslağınız <strong>{choice.row.title}</strong> · Bölüm {choice.row.chapter+1} · {new Date(choice.row.time).toLocaleString("tr-TR")}</p>
   <button className={s.primary} onClick={()=>load(()=>readStudioDraft(member,choice.row),false,null,choice.row)}>Son taslaktan devam et</button></>:<p>Yerel taslaklar kontrol edilemedi. Özgün dosyayı açabilir veya daha sonra tekrar deneyebilirsiniz.</p>}
   {" "}<button className={s.secondary} onClick={()=>load(choice.original,false,choice.localId)}>Özgün EPUB’u aç</button>
   {" "}<button className={s.secondary} onClick={()=>promptSource(null)}>Vazgeç</button>
 </div>}
 <div hidden={!!choice}>
 {member&&<details><summary>Bu tarayıcıdaki EPUB taslaklarım ({list.length})</summary>
   <p>Her kayıt ayrı bir kopyadır. Tarayıcı verilerini temizlemeden önce saklamak istediğiniz sürümleri indirin.</p>
   {skipped>0&&<p role="status">{skipped} sürümün dosyası eksik veya baskı bilgisi tutarsız. Bu sürümler listede gösterilmiyor. Kayıtlarınız silinmedi.</p>}
   {listError&&<button onClick={()=>reload(n=>n+1)}>Listeyi yeniden yükle</button>}
   {list.length>0&&<>
     <div className={s.controls}>
       <label>Taslaklarda ara<input type="search" placeholder="Kitap, dosya veya baskı" value={search} onChange={e=>{setSearch(e.target.value);setLimit(10)}}/></label>
       <label>Göster<select value={scope} onChange={e=>{setScope(e.target.value);setLimit(10)}}>
         <option value="all">Tüm sürümler</option>
         <option value="latest">Her baskının son sürümü</option>
         <option disabled={!edition} value="current">Açık baskının sürümleri</option>
       </select></label>
       {(search||scope!=="all")&&<button onClick={()=>{setSearch("");setScope("all");setLimit(10)}}>Filtreleri temizle</button>}
     </div>
     <p role="status">{versions.count?versions.count+" sürüm bulundu. En yeni kayıtlar önce gösterilir.":"Bu seçimle eşleşen sürüm yok."}</p>
   </>}
   {versions.visible.map(row=><div className={s.row} key={row.version}>
     <span style={{overflowWrap:"anywhere"}}><b>{row.title}</b>{versions.latest.get(row.edition)===row&&" · Son sürüm"}{opened.current===row.version&&" · Çalışma masasında"} · {row.edition.startsWith("file-")?row.filename:row.edition} · Bölüm {row.chapter+1} · Sayfa {row.page+1} · {new Date(row.time).toLocaleString("tr-TR")}</span>
     <button disabled={busy||selected!==null} onClick={()=>choose({draft:row})}>Sürümü aç</button>
     <button disabled={busy} onClick={()=>downloadVersion(row)}>Sürümü indir</button>
     <button disabled={busy} onClick={()=>remove(row)}>Sürümü sil</button>
   </div>)}
   {versions.count>versions.visible.length&&<button onClick={()=>setLimit(n=>n+10)}>Daha fazla göster ({versions.count-versions.visible.length} kaldı)</button>}
 </details>}
 {message&&<p role="status">{message}</p>}
 {fallback&&<section aria-label="Önceki EPUB sürümü">
   <p>Bu baskının önceki kaydı · <strong>{fallback.title}</strong> · Bölüm {fallback.chapter+1} · {new Date(fallback.time).toLocaleString("tr-TR")}</p>
   <button className={s.primary} disabled={busy||selected!==null} onClick={()=>choose({draft:fallback})}>Önceki sürümü dene</button>{" "}
   <button className={s.secondary} disabled={busy} onClick={()=>offerPrevious(null)}>Vazgeç</button>
 </section>}
 {!book?<p>Katalogdan bir eser seçebilir veya bilgisayarından EPUB açabilirsin. Özgün dosya korunur. Giriş yaptıysan ayrıca bu tarayıcıda sürüm saklayabilirsin.</p>:<>
 {dirtyRef.current&&<p role="status">{selected!==null&&paragraphChanged(blocks[selected].parts,values)?"Paragraf düzenlemesini kaydetmeden önce uygula.":member?"Kaydedilmemiş değişiklikler var. Yeni sürüm kaydet veya EPUB kopyasını indir.":"Değişikliklerini saklamak için EPUB kopyasını indir."}</p>}
 {!title.trim()&&<p role="alert">Kitap adı boş olamaz.</p>}
 {edition&&!edition.startsWith("file-")&&<p>Baskı kodu <strong>{edition}</strong></p>}
 {book.tocWarning&&<p role="status">İçindekiler tam olarak okunamadı. Bölümler kitap sırasıyla açılır. İndirilen kopyada içindekiler otomatik onarılmaz.</p>}
 <BookCover book={book}/>
 <label>Kitap adı<input value={title} disabled={busy} onChange={e=>{setTitle(e.target.value);dirtyRef.current=hasStudioChanges(savedTitle.current,e.target.value,applied.current,selected===null?null:blocks[selected].parts,values)}}/></label>
 <div className={s.controls}><label>Bölüm<select value={index} disabled={busy||selected!==null} onChange={e=>go(+e.target.value)}>{book.chapters.map((c,i)=><option key={i} value={i}>{i+1} · {c.label}</option>)}</select></label><button className={s.primary} disabled={busy||selected!==null||!title.trim()} onClick={download}>EPUB kopyasını indir</button></div>
 {member&&<button className={s.secondary} disabled={!title.trim()||busy||selected!==null} onClick={save}>Yeni sürüm kaydet</button>}
 {selected!==null&&<p>Başka bir bölüme geçmeden önce düzeltmeyi uygulayın veya vazgeçin.</p>}
 {blocks.some(block=>block.links)&&<label>Bölüm içindeki başlıklar<select value="" disabled={busy||selected!==null} onChange={e=>jumpToBlock(Number(e.target.value))}>
 <option value="" disabled>Başlığa git</option>
 {blocks.map((block,i)=>block.links?.map((label,j)=><option key={i+"-"+j} value={i}>{label}</option>))}
 </select></label>}
 <div ref={paper} className={s.paper}><p className={s.kicker}>{book.chapters[index].label}</p>
 {!blocks.length&&<p>Bu sayfada düzenlenebilir metin yok.</p>}
 {blocks.slice(page*24,page*24+24).map((b,j)=>{const i=page*24+j;return selected===i?<div key={i}>{values.map((v,k)=><label key={k}>Metin{values.length>1?" · "+(k+1):""}<textarea disabled={busy} value={v} onChange={e=>{const next=values.map((old,n)=>n===k?e.target.value:old);dirtyRef.current=hasStudioChanges(savedTitle.current,title,applied.current,b.parts,next);setValues(next)}}/></label>)}<button disabled={busy} onClick={apply}>Düzeltmeyi uygula</button> <button disabled={busy} onClick={cancel}>Vazgeç</button></div>:<button data-block={i} className={b.heading?s.headingLine:s.line} key={i} disabled={busy||selected!==null} title="Metni düzenle" onClick={()=>select(i)}>{b.parts.map(p=>p.value).join("")}</button>})}</div>
 {blocks.length>24&&<div className={s.row}><button disabled={busy||!page||selected!==null} onClick={()=>setPage(page-1)}>← Önceki metinler</button><span>{page+1} / {Math.ceil(blocks.length/24)}</span><button disabled={busy||(page+1)*24>=blocks.length||selected!==null} onClick={()=>setPage(page+1)}>Sonraki metinler →</button></div>}
 </>}</div></section>
}
