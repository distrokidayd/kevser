"use client";
import {useEffect,useState} from "react";
export default function SuhufMedia({item,scope}){
 const [preview,set]=useState(null);
 const file=item.localFile;
 useEffect(()=>{
   if(!file)return;
   const url=URL.createObjectURL(file);
   set({url,file});
   return ()=>URL.revokeObjectURL(url);
 },[file]);
 if(!item.media)return null;
 const src=file?(preview?.file===file?preview.url:null):"/api/suhuf-post?id="+encodeURIComponent(item.key.slice(2))+"&v="+item.revision+(scope?"&scope="+encodeURIComponent(scope):"");
 if(!src)return null;
 const style={display:"block",width:"100%",borderRadius:12,maxHeight:510,objectFit:"contain",marginBlock:14};
 if(item.media==="image")return <img loading="lazy" src={src} alt={item.title||"Gönderi fotoğrafı"} style={style}/>;
 const Player=item.media==="audio"?"audio":"video";
 return <Player controls playsInline preload="none" style={style} src={src}/>;
}
