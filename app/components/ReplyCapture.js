"use client";
import {useState,useRef,useEffect} from "react";
import {accepted,mediaKind} from "../lib/localMedia.mjs";

export default function ReplyCapture({kind,file,save,onRecording,mediaEnabled}){
 const video=kind==="video",live=useRef(null),rec=useRef(null),epoch=useRef(0);
 const [url,setUrl]=useState(""),[stream,setStream]=useState(null),[mode,setMode]=useState("file");
 const [warning,warn]=useState(""),[recording,setRecording]=useState(false);
 useEffect(()=>{
   if(!file){setUrl("");return}
   const src=URL.createObjectURL(file);
   setUrl(src);
   return ()=>URL.revokeObjectURL(src);
 },[file]);
 useEffect(()=>{
   if(live.current)live.current.srcObject=stream;
   return ()=>stream?.getTracks().forEach(t=>t.stop());
 },[stream]);
 useEffect(()=>{
   if(!recording)return;
   function preventLoss(event){event.preventDefault();event.returnValue=""}
   window.addEventListener("beforeunload",preventLoss);
   return ()=>window.removeEventListener("beforeunload",preventLoss);
 },[recording]);
 useEffect(()=>()=>{epoch.current++;if(rec.current?.state==="recording")rec.current.stop()},[]);
 async function start(){
   const version=++epoch.current;
   warn("");
   try{
     if(!window.MediaRecorder)throw Error();
     const input=await navigator.mediaDevices.getUserMedia({video,audio:true});
     if(version!==epoch.current){input.getTracks().forEach(t=>t.stop());return}
     setStream(input);
   }catch{if(version===epoch.current)warn("Aygıt açılamadı. Tarayıcı iznini kontrol edin veya dosya seçin.")}
 }
 function record(){
   try{
     const recorder=new MediaRecorder(stream),parts=[];
     rec.current=recorder;
     recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
     recorder.onstop=()=>{
       setRecording(false);onRecording(false);setStream(null);
       const mime=recorder.mimeType.split(";")[0];
       if(!parts.length||!mime.startsWith(kind+"/")){warn("Kayıt alınamadı.");return}
       save(new File(parts,"yanit."+mime.split("/")[1],{type:mime}));
     };
     recorder.onerror=()=>{
       setRecording(false);onRecording(false);setStream(null);
       warn("Kayıt kesildi. Dosyayı kontrol edin.");
     };
     recorder.start();setRecording(true);onRecording(true);
   }catch{setStream(null);warn("Tarayıcı bu kayıt biçimini desteklemiyor.")}
 }
 const Player=video?"video":"audio";
 return <section>
   <div><button type="button" disabled={recording} aria-pressed={mode==="file"} onClick={()=>{epoch.current++;setStream(null);setMode("file")}}>Dosya yükle</button>{" "}
   <button type="button" aria-pressed={mode==="live"} onClick={()=>setMode("live")}>Canlı aktarım</button></div>
   {mode==="file"?<label>{video?"MP4, WebM, MOV":"MP3, M4A, OGG, WAV, WebM"}
     <input type="file" accept={accepted.split(",").filter(v=>v.startsWith(kind+"/")).join(",")} onChange={e=>{
       const choice=e.target.files?.[0];
       if(!choice)return;
       if(mediaKind(choice)!==kind){warn("Desteklenen biçimde bir dosya seçin.");return}
       save(choice);warn("");
     }}/></label>:!stream?<button type="button" onClick={start}>{video?"Kamerayı aç":"Mikrofonu aç"}</button>:
     <><Player muted playsInline autoPlay ref={live}/>
       <button type="button" onClick={()=>{if(!recording)record();else if(rec.current?.state==="recording")rec.current.stop()}}>{recording?"Kaydı bitir":"Kayda başla"}</button>
       {!recording&&<button type="button" onClick={()=>setStream(null)}>Aygıtı kapat</button>}</>}
   {recording&&<p role="status">Kayıt sürüyor. Sekme değiştirmek veya kapatmak için önce kaydı bitirin.</p>}
   {warning&&<p role="alert">{warning}</p>}
   {file&&url&&<><Player controls playsInline src={url}/><a href={url} download={file.name}>Dosyayı indir</a></>}
   <p>{mediaEnabled?"Deneme gönderimi için en fazla 3 MiB.":"Yerel önizleme. Medya henüz gönderilemez."} Pencereyi kapatmadan önce kaydınızı indirin.</p>
 </section>;
}
