"use client";
import {readerHeaders} from "../lib/readerReplies.mjs";
import {useState,useEffect,useRef} from "react";
import {accepted,mediaKind,localSource} from "../lib/localMedia.mjs";
import SlideText from "./SlideText";
import {draftKind,pptxType,packMedia,unpackMedia} from "../lib/mediaDraft.mjs";
import {VoteButtons} from "./VoteDialog";
import {newDay,balance,cast} from "../lib/voteDemo.mjs";
import s from "./mediaContribution.module.css";
import {useAuth,SignInButton} from "@clerk/nextjs";
import ReplyCapture from "./ReplyCapture";
import SealReturn from "./SealReturn";

function MediaVote(){
  const [state,set]=useState(()=>newDay());
  const [factor,change]=useState(4);
  function simulate({value}){
    if(value===undefined)return balance(state,"media",factor);
    set(cast(state,"media",factor,value));
  }
  return <section style={{borderTop:"1px solid #dbd4c4",marginTop:14,paddingTop:12}}>
    <strong>Örnek okur oyu</strong>
    <p>Bu dosya için puan hesabını deneyin. Dosya ve oy yayımlanmaz. Okur değişince deneme sıfırlanır.</p>
    <label>Okur <select value={factor} onChange={e=>{change(Number(e.target.value));set(newDay())}}>
      <option value={4}>Mühürlü · ×4</option><option value={1}>Mühürsüz · ×1</option>
    </select></label>
    <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
      <VoteButtons key={factor} simulate={simulate} onSaved={()=>{}}/>
    </div>
    <p role="status">Örnek puan · {state.votes.media?.score??0}<br/>Kalan hak · {state.positive} olumlu · {state.negative} olumsuz</p>
  </section>
}

function useLocalSource(file){
  const [source,setSource]=useState(null);
  useEffect(()=>{
    if(!file){setSource(null);return}
    const next=localSource(file);
    setSource(next);
    return next.release;
  },[file]);
  return file && source?.file===file ? source.url : null;
}

export default function MediaContribution(props){
  const {userId,sessionId,isLoaded}=useAuth();
  if(!isLoaded)return null;
  return <MediaForm key={JSON.stringify([userId,sessionId,props.slug,props.edition])} {...props} userId={userId} sessionId={sessionId}/>;
}
function MediaForm({userId,sessionId,onRecording,edition,title,language,hidden,trial=true,slug,sealUrl,onSaved}){

  const [posting,setPosting]=useState(false),[required,setRequired]=useState(false);
  const [message,setMessage]=useState("");
  useEffect(()=>{setRequired(false);setMessage("")},[userId]);
  const [pending,setPending]=useState(null);
  const [capture,setCapture]=useState(null),[recording,setRecording]=useState(false);
  useEffect(()=>{
    onRecording?.(recording);
    return ()=>onRecording?.(false);
  },[recording,onRecording]);
  const [file,setFile]=useState(null);
  const [caption,setCaption]=useState(null);
  const [section,setSection]=useState("");
  const [note,setNote]=useState("");
  const [description,setDescription]=useState("");
  const [error,setError]=useState("");
  const [captionError,setCaptionError]=useState("");
  const [busy,wait]=useState(false),[notice,tell]=useState("");
  const importer=useRef(null);
  const subtitlePicker=useRef(null);
  const player=useRef(null);
  const picker=useRef(null);
  const box=useRef(null);
  useEffect(()=>{
    function reveal(){
      if(location.hash==="#medya-katkisi"&&box.current){
        box.current.open=true;
        box.current.scrollIntoView({block:"start"});
      }
    }
    reveal();
    window.addEventListener("hashchange",reveal);
    return ()=>window.removeEventListener("hashchange",reveal);
  },[]);
  const url=useLocalSource(file),subtitles=useLocalSource(caption);
  const kind=draftKind(file),localOnly=!!kind&&!mediaKind(file);
  useEffect(()=>{
    if(hidden){player.current?.pause();setCapture(pending?.type?.split("/")[0]||null);setRecording(false)}
  },[hidden,pending]);
  function acceptRecording(next){
    if((file||caption||description)&&!window.confirm("Yeni kayıt mevcut medya, altyazı ve yazılı dökümün yerine geçsin mi? Kitaptaki yer ve katkı açıklaması korunur."))return;
    choose(next);setPending(null);
    picker.current.value="";
    if(subtitlePicker.current)subtitlePicker.current.value="";
    setCapture(null);
    tell("Kayıt hazır. Önizleyip taslağı indirebilirsiniz.");
  }
  function choose(next){
    setMessage("");setRequired(false);
    if(next&&!draftKind(next)){tell("Desteklenmeyen veya boş dosya. Açık taslak korunuyor.");picker.current.value="";return}
    tell("");setCaption(null);setCaptionError("");setDescription("");
    setError("");setFile(next);
  }
  function save(){
    try{
      const data=packMedia({edition,file,caption,section,note,description});
      const link=document.createElement("a");
      link.href=URL.createObjectURL(data);
      link.download="Kevser-"+edition+"-"+Date.now()+".kevsermedya";
      setTimeout(()=>URL.revokeObjectURL(link.href),60000);
      link.click();
      tell("İndirme başlatıldı. Sayfadan ayrılmadan önce dosyanın kaydedildiğini kontrol edin.");
    }catch(e){tell(e.message)}
  }
  async function restore(event){
    const data=event.target.files?.[0];
    event.target.value="";
    if(!data)return;
    wait(true);tell("");
    try{
      const draft=await unpackMedia(data,edition);
      if((file||section||note||description)&&!confirm("Açık çalışmanın yerine bu taslak getirilsin mi? Kaydedilmemiş değişiklikler kaybolur."))return;
      picker.current.value="";
      choose(draft.file);setCaption(draft.caption);setSection(draft.section);setNote(draft.note);setDescription(draft.description);
      tell("Taslak açıldı. Dosya cihazınızda kaldı.");
    }catch(e){tell(e.message)}
    finally{wait(false)}
  }
  async function publish(){
    if(localOnly||trial||posting||busy||!userId||!file||!note.trim()||error||captionError)return;
    if(!confirm(title+" · "+language+"\n"+file.name+" ve açıklamalarınız test ortamındaki okurlara açılacak. Yeni katkı, günlük üç hakkınızdan birini kullanır."+
      (caption?" Altyazı yalnız taslakta kalacak.":"")+" Paylaşmak istiyor musunuz?"))return;
    const form=new FormData();
    form.set("file",file,"media");
    for(const [k,v] of Object.entries({member:userId,edition,book:slug,section,note,description}))form.set(k,v);
    setPosting(true);setMessage("");setRequired(false);
    try{
      const res=await fetch("/api/contribution-media",{method:"POST",headers:{...readerHeaders(userId,sessionId),"x-kevser-media":"publish"},body:form});
      const result=await res.json();
      if(!res.ok){setRequired(res.status===403);setMessage(result.error||"Katkı gönderilemedi.");return}
      setMessage(result.duplicate?"Bu dosya bu esere daha önce gönderilmiş. Açıklama değiştirilmedi, yeni hak kullanılmadı.":"Katkınız kaydedildi.");
      onSaved();
    }catch{setMessage("Gönderim doğrulanamadı. Katkılar listesini kontrol edin.")}
    finally{setPosting(false)}
  }
  function failed(){setError("Tarayıcı bu dosyayı açamadı. Başka bir dosya seçin.")}
  return <details ref={box} id="medya-katkisi" hidden={hidden} className={s.box}
    onToggle={event=>{if(!event.currentTarget.open){player.current?.pause();setCapture(pending?.type?.split("/")[0]||null);setRecording(false)}}}>
    <summary onClick={e=>{if(recording)e.preventDefault()}}>{trial?"Görüntü aktarımı, ses veya görsel katkısını önizle":"Görüntü aktarımı, ses veya görsel katkısı ekle"}</summary>
    <p>Taslağı indirerek aynı baskıda yeniden açabilirsiniz. Dosya medyanızı ve metinlerinizi içerir. Sunucuya gönderilmez ve günlük katkı hakkınızı kullanmaz.</p>
    <fieldset disabled={busy||posting} style={{border:0,padding:0,marginBottom:14}}>
      <legend>Medya kaynağı</legend>
      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
        {[[null,"Dosya yükle"],["video","Görüntü aktarımı"],["audio","Ses kaydı"]].map(([value,label])=>
          <button type="button" key={label} disabled={recording||!!pending} aria-pressed={capture===value}
            style={capture===value?{background:"#175347",color:"white"}:{}}
            onClick={()=>{player.current?.pause();setCapture(value)}}>{label}</button>)}
      </div>
      {capture&&!hidden&&<ReplyCapture liveOnly key={capture} kind={capture} onRecording={setRecording} save={setPending} file={pending} mediaEnabled={!trial}/>}
      {pending&&<div><button type="button" onClick={()=>acceptRecording(pending)}>Kaydı katkıya ekle</button>{" "}<button type="button" onClick={()=>{if(window.confirm("Yeni kayıt silinsin mi?"))setPending(null)}}>Yeni kaydı sil</button></div>}
    </fieldset>
    <div className={s.grid}>
      <fieldset disabled={busy||posting||!!capture} style={{border:0,padding:0,margin:0,minWidth:0}}>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:12}}>
          <button type="button" onClick={()=>importer.current.click()}>Taslağı aç</button>
          <input hidden ref={importer} type="file" accept=".kevsermedya" onChange={restore}/>
          <button type="button" style={{background:"#175347",color:"white",opacity:file?1:.55}}
            disabled={!file||!!error||!!captionError} onClick={save}>Taslağı indir</button>
        </div>
        <div role="status">{busy?"Taslak okunuyor…":notice}</div>
        {file&&<p>{file.name}{caption?" · Altyazı eklendi":""}</p>}
        <label hidden={!!capture}>Dosya seç<input type="file" ref={picker} accept={accepted+",image/gif,.pptx,"+pptxType}
          onChange={e=>{const next=e.target.files?.[0];if(next)choose(next)}}/></label>
        <small>MP4, WebM, MOV, MP3, M4A, OGG, WAV, JPG, PNG, WebP · GIF ve PowerPoint (.pptx) yalnız yerel taslakta.</small>
        {localOnly&&<p role="status">Bu dosyayı taslak olarak indirebilirsiniz. Paylaşım için MP4 veya WebM kullanın.</p>}
        {error&&<p role="alert">{error}</p>}
        <label>Kitaptaki yeri<input placeholder="Bölüm, sayfa veya rubai numarası" value={section} onChange={e=>setSection(e.target.value)}/></label>
        <label>Katkı açıklaması<textarea dir="auto" rows={3} value={note} onChange={e=>setNote(e.target.value)}/></label>
        {kind&&<label>{kind==="image"?"Görselin alternatif metni":kind==="slides"?"Sunum açıklaması":"Konuşmanın yazılı dökümü"}<textarea rows={3} dir="auto" value={description} onChange={e=>setDescription(e.target.value)}/></label>}
        {kind==="video"&&<label key={url}>Türkçe altyazı (.vtt, isteğe bağlı)
          <input type="file" ref={subtitlePicker} accept=".vtt,text/vtt" onChange={e=>{
            const f=e.target.files?.[0];
            if(!f)return;
            const valid=f.size>0&&/\.vtt$/i.test(f.name);
            setCaptionError(valid?"":"Geçerli bir VTT dosyası seçin.");setCaption(valid?f:null);
          }}/></label>}
        {captionError&&<p role="alert">{captionError}</p>}
        {(caption||captionError)&&<button type="button" onClick={()=>{setCaption(null);setCaptionError("");subtitlePicker.current.value=""}}>Altyazıyı kaldır</button>}{" "}
        <button type="button" onClick={()=>{
          if((file||section||note||description)&&!confirm("Açık taslak temizlensin mi? İndirdiğiniz dosyalar korunur."))return;
          choose(null);setSection("");setNote("");picker.current.value="";
        }}>Taslağı temizle</button>
        {!trial&&<section style={{marginTop:16,borderTop:"1px solid #dbd4c4"}}>
          <p>Test paylaşımı için bu eserin mührü ve katkı açıklaması gerekir. Dosya sınırı 3 MiB. Altyazı yalnızca taslağa eklenir.</p>
          {file?.size>3145728&&<p role="alert">Paylaşmak için daha küçük bir dosya seçin. Taslağı yine indirebilirsiniz.</p>}
          {!userId&&<p>Giriş yaptığınızda form sıfırlanır. Çalışmanızı korumak için önce taslağı indirin. Girişten sonra aynı baskıda yeniden açabilirsiniz.</p>}
          {!userId?<SignInButton mode="modal"><button type="button">Paylaşmak için giriş yap</button></SignInButton>:
            <button type="button" disabled={localOnly||!userId||!file||file.size>3145728||!note.trim()||!!error||!!captionError}
              onClick={publish}>{posting?"Gönderiliyor…":"Katkıyı paylaş"}</button>}
          <p role="status">{message}</p>
          {required&&<SealReturn member={userId} sessionId={sessionId} slug={slug} url={sealUrl} required={required} busy={posting}
            setRequired={setRequired} setMessage={setMessage}/>}
        </section>}
      </fieldset>
      <article>
        <small>OKUR GÖRÜNÜMÜ</small>
        <h3>{title}{section.trim()&&" · "+section}</h3>
        {language&&<p>{language}</p>}
        {!url&&!error&&<p>Dosya seçtiğinizde burada görünecek.</p>}
        {kind==="slides"&&<SlideText file={file}/>}
        {url&&kind==="image"&&<img src={url} alt={description||"Katkı görseli"} onError={failed}/>}
        {url&&kind==="audio"&&<audio ref={player} src={url} controls preload="metadata" onError={failed}/>}
        {url&&kind==="video"&&<video ref={player} src={url} controls playsInline preload="metadata" onError={failed}>
          {subtitles&&<track key={subtitles} kind="captions" label="Türkçe" srcLang="tr" src={subtitles} default onError={()=>setCaptionError("Altyazı okunamadı. VTT biçimini kontrol edin.")}/>}
        </video>}
        <p dir="auto">{note}</p>
        {description&&kind!=="image"&&<details><summary>Yazılı döküm</summary><p dir="auto">{description}</p></details>}
        {trial&&url&&!error&&!captionError&&<MediaVote key={url}/>}
      </article>
    </div>
  </details>;
}
