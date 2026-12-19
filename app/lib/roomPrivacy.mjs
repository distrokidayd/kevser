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
