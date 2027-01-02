import {publicName} from "./publication.mjs";
export const socialTabs={received:"Gelen istekler",friends:"Arkadaşlarım",sent:"Gönderilen istekler",following:"Takip ettiklerim"};
export const pageSize=12;
export function trialKey(member,kind,target){
 return JSON.stringify(["kevser-social-preview",member,kind,target]);
}
export function trialRows(storage,member,tab){
 const result=[];
 if(!member||!["sent","following"].includes(tab))return result;
 for(let i=0;i<storage.length;i++){
   const key=storage.key(i);
   if(!key?.startsWith('["kevser-social-preview",'))continue;
   try{
     const [,owner,kind,target]=JSON.parse(key);
     if(owner!==member||!["member","author"].includes(kind)||typeof target!=="string")continue;
     const state=JSON.parse(storage.getItem(key));
     if(tab==="sent"?kind==="member"&&state.relation==="sent":state.following===true)
       result.push({kind,target,name:kind==="author"?target:publicName({username:state.name})||"Kevser okuru"});
   }catch{}
 }
 return result;
}
export async function socialPage(db,member,tab,page){
 if(!member||!Object.hasOwn(socialTabs,tab)||!Number.isSafeInteger(page)||page<0||page>100000)throw Error("scope");
 const following=tab==="following",incoming=tab==="received";
 const peer=incoming?"sender":"recipient";
 const friends=tab==="friends";
 // The PostgREST disjunction accepts filter syntax, so only interpolate a Clerk identifier.
 if(friends&&!/^[A-Za-z0-9_-]+$/.test(member))throw Error("member");
 const query=friends?
   db.from("reader_connections").select("sender,recipient").eq("accepted",true)
    .or("sender.eq."+member+",recipient.eq."+member):
   following?
   db.from("reader_follows").select("target_kind,target_id,created_at").eq("member_id",member):
   db.from("reader_connections").select(peer).eq(incoming?"recipient":"sender",member).eq("accepted",false);
 const sorted=query.order("created_at",{ascending:false});
 if(friends)sorted.order("sender").order("recipient");
 else sorted.order(following?"target_id":peer);
 const {data,error}=await sorted.range(page*pageSize,(page+1)*pageSize);
 if(error)throw Error("read");
 const rows=data.slice(0,pageSize).map(r=>{
   if(following)return {kind:r.target_kind,target:r.target_id,...(r.target_kind==="author"&&r.created_at?{since:r.created_at}:{})};
   if(!friends)return {kind:"member",target:r[peer]};
   if(r.sender!==member&&r.recipient!==member)throw Error("scope");
   return {kind:"member",target:r.sender===member?r.recipient:r.sender};
 });
 const ids=rows.filter(r=>r.kind==="member").map(r=>r.target);
 const names=new Map();
 if(ids.length){
   const profiles=await db.from("profiles").select("id,username,email").in("id",ids);
   if(profiles.error)throw Error("profiles");
   for(const p of profiles.data)names.set(p.id,publicName(p));
 }
 return {more:data.length>pageSize,rows:rows.map(r=>({...r,name:r.kind==="author"?r.target:names.get(r.target)||"Kevser okuru"}))};
}
