"use client";
import {useState,useRef,useEffect,useLayoutEffect} from "react";
import {captureReply,inputSession} from "../lib/replyRecorder.mjs";
import {accepted,mediaKind} from "../lib/localMedia.mjs";

export default function ReplyCapture({kind,file,save,onRecording,mediaEnabled,liveOnly=false}){
 const video=kind==="video",live=useRef(null),rec=useRef(null),epoch=useRef(0);
 const [device]=useState(inputSession);
 const [url,setUrl]=useState(""),[stream,setStream]=useState(null),[mode,setMode]=useState(liveOnly?"live":"file");
 const [waiting,wait]=useState(false);
 const [warning,warn]=useState(""),[recording,setRecording]=useState(false);
 useEffect(()=>{
   if(!file){setUrl("");return}
   const src=URL.createObjectURL(file);
   setUrl(src);
   return ()=>URL.revokeObjectURL(src);
 },[file]);
 useEffect(()=>{
   if(live.current)live.current.srcObject=stream;
   const player=live.current;
   return ()=>{if(player)player.srcObject=null};
 },[stream]);
 useEffect(()=>{
   if(!recording)return;
   function preventLoss(event){event.preventDefault();event.returnValue=""}
   window.addEventListener("beforeunload",preventLoss);
   return ()=>window.removeEventListener("beforeunload",preventLoss);
 },[recording]);
 useLayoutEffect(()=>()=>{epoch.current++;device.close();rec.current?.cancel()},[device]);
 async function start(){
   if(waiting||stream)return;
   wait(true);
   const version=++epoch.current;
   warn("");
   try{
     if(!window.MediaRecorder)throw Error();
     const input=await navigator.mediaDevices.getUserMedia({video,audio:true});
     if(!device.accept(input,version===epoch.current))return;
     setStream(input);
   }catch(error){
     if(version===epoch.current)warn(error.name==="NotAllowedError"?"İzin verilmedi. Tarayıcı ayarlarını kontrol edin veya dosya yükleyin.":"Aygıt açılamadı. Bağlantısını kontrol edin veya dosya seçin.");
   }finally{if(version===epoch.current)wait(false)}
 }
 function cancel(){
   epoch.current++;device.close();wait(false);
   rec.current?.cancel();rec.current=null;
   setRecording(false);onRecording(false);setStream(null);
 }
 function record(){
   if(rec.current||!stream)return;
   try{
     rec.current=captureReply(new MediaRecorder(stream),kind,result=>{
       device.close();rec.current=null;setRecording(false);onRecording(false);setStream(null);
       if(result)save(result);
       else warn("Kayıt tamamlanamadı. Önceki dosyanız korunuyor.");
     });
     setRecording(true);onRecording(true);
   }catch{device.close();setStream(null);warn("Tarayıcı bu kayıt biçimini desteklemiyor.")}
 }
 const Player=video?"video":"audio";
 return <section>
   {!liveOnly&&<div><button type="button" disabled={recording} aria-pressed={mode==="file"} onClick={()=>{cancel();setMode("file");warn("")}}>Dosya yükle</button>{" "}
   <button type="button" aria-pressed={mode==="live"} onClick={()=>setMode("live")}>Canlı aktarım</button></div>}
   {liveOnly&&file?null:mode==="file"?<label>{video?"MP4, WebM, MOV":"MP3, M4A, OGG, WAV, WebM"}
     <input type="file" accept={accepted.split(",").filter(v=>v.startsWith(kind+"/")).join(",")} onChange={e=>{
       const choice=e.target.files?.[0];
       if(!choice)return;
       if(mediaKind(choice)!==kind){warn("Desteklenen biçimde bir dosya seçin.");return}
       save(choice);warn("");
     }}/></label>:waiting?<button type="button" onClick={cancel}>İzin bekleniyor · Vazgeç</button>:!stream?<button type="button" onClick={start}>{video?"Kamerayı aç":"Mikrofonu aç"}</button>:
     <><Player style={{maxWidth:"100%"}} muted playsInline autoPlay ref={live}/>
       <button type="button" onClick={()=>{if(!recording)record();else rec.current?.stop()}}>{recording?"Kaydı bitir":"Kayda başla"}</button>
       <button type="button" onClick={()=>{if(!recording||window.confirm("Bu kayıttan vazgeçilsin mi?"))cancel()}}>{recording?"Kaydı iptal et":"Aygıtı kapat"}</button></>}
   {recording&&<p role="status">Kayıt sürüyor. Sekme değiştirmek veya kapatmak için önce kaydı bitirin.</p>}
   {warning&&<p role="alert">{warning}</p>}
   {file&&url&&<><Player controls playsInline src={url}/><a href={url} download={file.name}>Dosyayı indir</a></>}
   <p>{mediaEnabled?"Deneme gönderimi için en fazla 3 MiB.":"Yerel önizleme. Medya henüz gönderilemez."} Pencereyi kapatmadan önce kaydınızı indirin.</p>
 </section>;
}
