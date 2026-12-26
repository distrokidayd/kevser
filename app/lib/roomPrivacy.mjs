import {readerHeaders} from "./readerReplies.mjs";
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

export function roomScoreWarning(kind,score,hasDraft=false){
 if(kind!=="event")return "";
 const kept=hasDraft?" Taslağınız bu pencerede duruyor. Puanınız yeterli olduğunda kendiniz gönderebilirsiniz.":"";
 if(!Number.isSafeInteger(score))return "Profil puanı doğrulanamadı. Etkinlik için en az 400 profil puanı gerekiyor."+kept;
 return score>=400?"":"Etkinlik oluşturmak için en az 400 profil puanı gerekiyor. Puanınız "+score+". Eksik puan "+(400-score)+". Etkinliklere yanıt verebilirsiniz."+kept;
}

// Only the clicked name should initiate a relationship lookup.
export function roomPerson(feed,item,viewer,expanded){
 if(!feed?.signed||!roomSessionMatches(feed,viewer)||!item?.member)return null;
 const person={name:item.name};
 if(!expanded)return person;
 person.target=item.member;
 if(typeof item.handle==="string"&&/^[a-z0-9_]{3,32}$/.test(item.handle))
   person.href="/@"+item.handle;
 return person;
}

export function exampleRoom(kind,member,posts){
 const seed={id:"example",created_at:"2026-12-20T12:00:00Z",name:member?"Deniz":"***"};
 const items=kind==="event"?[{...seed,title:"Okuma buluşması",body:"Pazartesi saat 19.00’da ilk bölümü birlikte konuşalım.",replies:posts.filter(p=>p.kind==="answer").length}]:
   [...posts.filter(p=>p.kind===kind).map(p=>({...p,name:"Siz"})),...(kind==="chat"?[{...seed,body:"Kitabın ilk bölümünde hangi cümle sizi durup düşünmeye çağırdı?"}]:[])];
 return {example:true,signed:!!member,viewer:member||null,score:member?0:null,items:member?items:items.filter(m=>m.id===seed.id).map(m=>({...m,replies:0}))};
}

export function watchRoomVisibility(doc,win,onChange){
 const hide=()=>onChange(false);
 const sync=()=>onChange(!doc.hidden);
 doc.addEventListener("visibilitychange",sync);
 win.addEventListener("pagehide",hide);
 win.addEventListener("pageshow",sync);
 sync();
 return ()=>{
   doc.removeEventListener("visibilitychange",sync);
   win.removeEventListener("pagehide",hide);
   win.removeEventListener("pageshow",sync);
 };
}

export function visibleRoom(feed,query,member,active){
 if(!active||!feed||feed.query!==query||!roomSessionMatches(feed,member))return null;
 return feed;
}

// Resolve against the current post owner before leaving the room.
export async function currentRoomProfile(feed,item,viewer,request,signal,sessionId){
 if(!roomPerson(feed,item,viewer,true)?.href||!item.id)return null;
 const params=new URLSearchParams(feed.query);
 params.delete("before");
 params.set("anchor",item.id);
 const res=await request("/api/book-room?"+params,{cache:"no-store",signal,headers:readerHeaders(viewer,sessionId)});
 if(!res.ok||signal.aborted)return null;
 const latest=await res.json();
 if(signal.aborted||!Array.isArray(latest?.items))return null;
 const row=latest.items.find(m=>m.id===item.id&&m.member===item.member);
 return roomPerson(latest,row,viewer,true)?.href||null;
}

// A poll begun before a write must not restore a revoked session or outdated score.
export function roomPollExpired(generation,signal){
 const version=generation.current;
 return ()=>signal.aborted||version!==generation.current;
}

export function roomPostOutcome(generation,ok,result){
 if(!ok||!result?.ok){
   if(result?.sessionChanged){generation.current++;return "session"}
   if(result?.refreshScore){generation.current++;return "score"}
   return "failed";
 }
 generation.current++;
 return "sent";
}
