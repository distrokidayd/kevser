"use client";
import {useState,useEffect,useRef} from "react";
import {accepted,mediaKind,localSource} from "../lib/localMedia.mjs";
import s from "./mediaContribution.module.css";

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

export default function MediaContribution({title,language,hidden}){
  const [file,setFile]=useState(null);
  const [caption,setCaption]=useState(null);
  const [section,setSection]=useState("");
  const [note,setNote]=useState("");
  const [description,setDescription]=useState("");
  const [error,setError]=useState("");
  const [captionError,setCaptionError]=useState("");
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
  const kind=mediaKind(file);
  useEffect(()=>{if(hidden)player.current?.pause()},[hidden]);
  function choose(next){
    setCaption(null);setCaptionError("");setDescription("");
    setError(next&&!mediaKind(next)?"Dosya boş veya biçimi desteklenmiyor. MP4, WebM, MP3, WAV, JPG, PNG veya WebP deneyin.":"");
    setFile(mediaKind(next)?next:null);
  }
  function failed(){setError("Tarayıcı bu dosyayı açamadı. Başka bir dosya seçin.")}
  return <details ref={box} id="medya-katkisi" hidden={hidden} className={s.box}
    onToggle={event=>{if(!event.currentTarget.open)player.current?.pause()}}>
    <summary>Video, ses veya görsel katkısını önizle</summary>
    <p>Dosya ve metinler bu sekmede kalır. Sayfadan ayrıldığınızda silinir. Bu deneme günlük katkı hakkınızı kullanmaz.</p>
    <div className={s.grid}>
      <div>
        <label>Dosya seç<input type="file" ref={picker} accept={accepted}
          onChange={e=>{const next=e.target.files?.[0];if(next)choose(next)}}/></label>
        {error&&<p role="alert">{error}</p>}
        <label>Kitaptaki yeri<input placeholder="Bölüm, sayfa veya rubai numarası" value={section} onChange={e=>setSection(e.target.value)}/></label>
        <label>Katkı açıklaması<textarea dir="auto" rows={3} value={note} onChange={e=>setNote(e.target.value)}/></label>
        {kind&&<label>{kind==="image"?"Görselin alternatif metni":"Konuşmanın yazılı dökümü"}<textarea rows={3} dir="auto" value={description} onChange={e=>setDescription(e.target.value)}/></label>}
        {kind==="video"&&<label key={url}>Türkçe altyazı (.vtt, isteğe bağlı)
          <input type="file" accept=".vtt,text/vtt" onChange={e=>{
            const f=e.target.files?.[0];
            if(!f)return;
            const valid=f.size>0&&/\.vtt$/i.test(f.name);
            setCaptionError(valid?"":"Geçerli bir VTT dosyası seçin.");setCaption(valid?f:null);
          }}/></label>}
        {captionError&&<p role="alert">{captionError}</p>}
        <button type="button" onClick={()=>{choose(null);setSection("");setNote("");picker.current.value=""}}>Taslağı temizle</button>
      </div>
      <article>
        <small>OKUR GÖRÜNÜMÜ</small>
        <h3>{title}{section.trim()&&" · "+section}</h3>
        {language&&<p>{language}</p>}
        {!url&&!error&&<p>Dosya seçtiğinizde burada görünecek.</p>}
        {url&&kind==="image"&&<img src={url} alt={description||"Katkı görseli"} onError={failed}/>}
        {url&&kind==="audio"&&<audio ref={player} src={url} controls preload="metadata" onError={failed}/>}
        {url&&kind==="video"&&<video ref={player} src={url} controls playsInline preload="metadata" onError={failed}>
          {subtitles&&<track key={subtitles} kind="captions" label="Türkçe" srcLang="tr" src={subtitles} default onError={()=>setCaptionError("Altyazı okunamadı. VTT biçimini kontrol edin.")}/>}
        </video>}
        <p dir="auto">{note}</p>
        {description&&kind!=="image"&&<details><summary>Yazılı döküm</summary><p dir="auto">{description}</p></details>}
      </article>
    </div>
  </details>;
}
