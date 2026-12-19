export const maxVoice=3*1024*1024;
export function voiceType(bytes,type){
 if(bytes.length<16||bytes.length>maxVoice)return null;
 const tag=(i,n)=>String.fromCharCode(...bytes.subarray(i,i+n));
 if(["audio/wav","audio/x-wav","audio/wave"].includes(type)&&tag(0,4)==="RIFF"&&tag(8,4)==="WAVE")return "audio/wav";
 if(["audio/mpeg","audio/mp3"].includes(type)&&(tag(0,3)==="ID3"||(bytes[0]===255&&(bytes[1]&224)===224)))return "audio/mpeg";
 if(["audio/mp4","audio/x-m4a"].includes(type)&&tag(4,4)==="ftyp")return "audio/mp4";
 if(type==="audio/ogg"&&tag(0,4)==="OggS")return type;
 if(type==="audio/webm"&&tag(0,4)==="\x1a\x45\xdf\xa3")return type;
 return null;
}
