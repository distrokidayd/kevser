export const kinds={note:"Yazı",article:"Makale",quote:"Kitap alıntısı"};
export function postInput(data){
 if(!data||!Object.hasOwn(kinds,data.kind)||typeof data.kind!=="string"||
    typeof data.published!=="boolean"||typeof data.pinned!=="boolean"||
    ![data.title,data.body,data.source].every(t=>typeof t==="string"&&!t.includes("\0"))||
    !data.body.trim()||data.kind==="quote"&&!data.source.trim()||
    data.kind==="article"&&!data.title.trim()||!Number.isSafeInteger(data.revision)||data.revision<0||
    !/^p-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(data.key))return null;
 return {kind:data.kind,title:data.title.trim(),body:data.body,source:data.source.trim(),
   pinned:data.pinned,published:data.published,revision:data.revision+1};
}
export function postOrder(items){
 return [...items].sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||Date.parse(b.added)-Date.parse(a.added));
}
export function visitorItems(page,active){
 if(!page.visible||!page.tabs.includes(active))return [];
 return page.items.filter(i=>i.section===active&&!page.hidden?.includes(i.key)&&(active!=="posts"||i.published)&&
   (!i.network||(i.published&&page.tabs.includes(i.network))));
}

export function sharedTarget(page,hash){
 if(!hash||!page.visible)return null;
 const match=page.items.find(i=>"#"+i.section+"-"+i.key===hash);
 return match&&visitorItems(page,match.section).includes(match)?match:null;
}
