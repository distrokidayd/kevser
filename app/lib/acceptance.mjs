import {voiceType,maxVoice} from "./voice.mjs";
export function acceptance(row){
 if(!row||typeof row.agreement_text!=="string"||!row.agreement_text.trim()||
    !row.accepted_at||!Number.isFinite(Date.parse(row.accepted_at)))return null;
 const hex=row.audio_bytes;
 if(typeof hex!=="string"||hex.length>2*maxVoice+2||hex.length%2||!hex.startsWith("\\x"))return null;
 const bytes=Buffer.from(hex.slice(2),"hex");
 if(bytes.length*2!==hex.length-2)return null;
 const mime=voiceType(bytes,row.audio_type);
 if(!mime)return null;
 return {agreement:row.agreement_text,acceptedAt:row.accepted_at,url:"data:"+mime+";base64,"+bytes.toString("base64")};
}
