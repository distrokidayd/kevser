import {mediaKind} from "./localMedia.mjs";

export function releaseInput(input){
 for(const track of input?.getTracks()||[])track.stop();
}

// Own the device as soon as permission resolves, even before React renders it.
export function inputSession(){
 let current=null;
 return {
   accept(input,valid){
     if(!valid||current){releaseInput(input);return false}
     current=input;
     return true;
   },
   close(){
     const previous=current;
     current=null;
     releaseInput(previous);
   }
 };
}

export function captureReply(recorder,kind,complete){
 let active=true;
 const parts=[];
 function detach(){
   active=false;
   recorder.ondataavailable=recorder.onstop=recorder.onerror=null;
 }
 function finish(file){
   if(!active)return;
   detach();
   complete(file);
 }
 recorder.ondataavailable=e=>{if(active&&e.data.size)parts.push(e.data)};
 recorder.onerror=()=>finish(null);
 recorder.onstop=()=>{
   if(!active)return;
   const mime=(recorder.mimeType||parts[0]?.type||"").split(";")[0];
   if(!parts.length||!mime.startsWith(kind+"/"))return finish(null);
   const suffix=mime==="audio/mp4"?"m4a":mime.split("/")[1];
   const file=new File(parts,"yanit."+suffix,{type:mime});
   finish(mediaKind(file)===kind?file:null);
 };
 try{recorder.start()}catch(err){detach();throw err}
 return {
   stop(){if(active&&recorder.state==="recording")recorder.stop()},
   cancel(){detach();if(recorder.state==="recording")recorder.stop()}
 };
}
