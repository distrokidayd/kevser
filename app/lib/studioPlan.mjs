const day=86400000;
export function planKey(account,demo,userId,loaded){
 if(!loaded)return null;
 if(!demo)return userId && account===userId ? "kevser-studio-work:"+account : null;
 return "kevser-studio-preview:"+JSON.stringify(userId||null);
}
export function readPlan(storage,key,books){
 if(!key)throw Error("Oturum bekleniyor.");
 const raw=storage.getItem(key);
 if(raw===null)return null;
 const plan=JSON.parse(raw);
 if(!books.some(b=>b.id===plan?.id)||!Number.isSafeInteger(plan.start)||plan.start<0||
    plan.start>8640000000000000-20*day||typeof plan.extended!=="boolean")
   throw Error("Plan okunamadı.");
 return plan;
}
export function savePlan(storage,key,previous,next,books){
 const saved=readPlan(storage,key,books);
 if(JSON.stringify(saved)!==JSON.stringify(previous))throw Error("Plan değişti.");
 if(next)storage.setItem(key,JSON.stringify(next));
 else storage.removeItem(key);
}
export function deadline(plan,now){
 const days=plan.extended?20:15;
 const end=plan.start+days*day;
 return {days,end,remaining:Math.max(0,Math.ceil((end-now)/day))};
}
