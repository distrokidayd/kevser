import {mediaKind} from "./localMedia.mjs";

export const pptxType="application/vnd.openxmlformats-officedocument.presentationml.presentation";
export function draftKind(file){
 if(!Number.isSafeInteger(file?.size)||file.size<=0)return null;
 if(file.type==="image/gif")return "image";
 if(file.type===pptxType&&/\.pptx$/i.test(file.name||""))return "slides";
 return mediaKind(file);
}

// Fixed header, UTF-8 manifest, original media bytes and optional WebVTT.
// Blob slices avoid converting the entire recording to a string in memory.
const magic="KEVSERM1";
const limit=1024*1024;
const invalid="Dosya geçerli bir Kevser medya taslağı değil.";
function check(m){
 if(!m||!["edition","section","note","description","name","type"].every(k=>typeof m[k]==="string")||
   !/^(?:\d+|popular-[a-z0-9-]+)-[a-z]{2,3}$/.test(m.edition)||!Number.isSafeInteger(m.size)||!draftKind(m)||
   !Number.isSafeInteger(m.subtitles)||m.subtitles<0||m.subtitles>0&&mediaKind(m)!=="video")throw Error(invalid);
}
export function packMedia({edition,file,caption,section,note,description}){
 if(!draftKind(file))throw Error("Önce bir medya dosyası seçin.");
 const meta={edition,section,note,description,name:file.name,type:file.type,size:file.size,subtitles:caption?.size||0};
 check(meta);
 const bytes=new TextEncoder().encode(JSON.stringify(meta));
 if(bytes.length>limit)throw Error("Metinler çok uzun. Açıklamayı veya dökümü kısaltın.");
 const header=new Uint8Array(12);
 header.set(new TextEncoder().encode(magic));
 new DataView(header.buffer).setUint32(8,bytes.length);
 return new Blob([header,bytes,file,...(caption?[caption]:[])],{type:"application/octet-stream"});
}
export async function unpackMedia(blob,edition){
 const header=await blob.slice(0,12).arrayBuffer();
 if(header.byteLength!==12||new TextDecoder().decode(header.slice(0,8))!==magic)throw Error(invalid);
 const end=12+new DataView(header).getUint32(8);
 if(end>limit+12||end>=blob.size)throw Error(invalid);
 let meta;
 try{meta=JSON.parse(await blob.slice(12,end).text())}catch{throw Error(invalid)}
 check(meta);
 if(meta.edition!==edition)throw Error("Bu taslak başka bir esere veya baskıya ait. Kaydettiğiniz baskıyı açın.");
 const {section,note,description,size,type,name,subtitles}=meta;
 if(end+size+subtitles!==blob.size)throw Error("Taslak dosyası eksik veya bozuk.");
 const file=new File([blob.slice(end,end+size)],name,{type});
 const caption=subtitles?new File([blob.slice(end+size)],"altyazi.vtt",{type:"text/vtt"}):null;
 return {file,caption,section,note,description};
}
