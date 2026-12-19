import {publicHandles} from "./readerSuhuf.mjs";

export async function roomFeed(data,member,profiles){
 const signed=!!member&&data.signed===true;
 const handles=signed&&profiles?await publicHandles(profiles,data.items.map(m=>m.member)):new Map();
 return {signed,viewer:signed?member:null,score:signed?data.score:null,more:data.more,
   items:data.items.map(({id,has_image,body,title,venue,starts_at,link,created_at,replies,member:owner,name})=>{
     const item={id,has_image,body,title,venue,starts_at,link,created_at,replies};
     if(!signed)return {...item,name:"***"};
     const handle=handles.get(owner);
     return {...item,member:owner,name,...(handle?{handle}:{})};
   })};
}
export function roomSessionMatches(data,member){
 return !data.signed||!!member&&data.viewer===member;
}

export function roomScoreWarning(kind,score){
 if(kind!=="event")return "";
 if(!Number.isSafeInteger(score))return "Profil puanı doğrulanamadı. Etkinlik için en az 400 profil puanı gerekiyor.";
 return score>=400?"":"Etkinlik oluşturmak için en az 400 profil puanı gerekiyor. Puanınız "+score+". Eksik puan "+(400-score)+". Etkinliklere yanıt verebilirsiniz.";
}
