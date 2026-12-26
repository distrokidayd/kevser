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
function visibleRows(page){
 const tabs=new Set(page.tabs),hidden=new Set(page.hidden);
 return i=>{
   if(!i||typeof i.key!=="string"||hidden.has(i.key)||!tabs.has(i.section))return false;
   if(i.network)return i.published===true&&tabs.has(i.network)&&
     (i.section===i.network?["only","both"].includes(i.placement):i.section==="posts"&&i.placement==="both");
   return i.section!=="posts"||i.published===true;
 };
}
export function visitorItems(page,active){
 if(!page.visible||!page.tabs.includes(active))return [];
 const visible=visibleRows(page);
 return page.items.filter(i=>visible(i)&&i.section===active);
}

// A library card represents the work, never a particular receipt or seal.
export function shelfCards(items){
 const seen=new Set();
 return items.flatMap(item=>{
   if(item?.section!=="books")return [item];
   const {key,title,body}=item;
   if(typeof key!=="string"||!/^b-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(key)||
      seen.has(key)||typeof title!=="string"||body!=null&&typeof body!=="string")return [];
   seen.add(key);
   return [{section:"books",key,title,body:body??null,added:null}];
 });
}

// suhuf_view selects only public pages and omits the visibility column.
export function publicSuhufPage(data,handle){
 if(!data||data.handle!==handle||("visible" in data&&data.visible!==true)||
    !Array.isArray(data.tabs)||!Array.isArray(data.items)||
    ("hidden" in data&&!Array.isArray(data.hidden)))return null;
 const {name,bio,font,motion,tint,revision,theme,two,tabs,cover,avatar,wallpaper}=data;
 return {handle,name,bio,font,motion,tint,revision,theme,two,tabs,visible:true,
   cover:cover===true,avatar:avatar===true,wallpaper:wallpaper===true,
   items:shelfCards(data.items.filter(visibleRows(data)))};
}

export function sharedTarget(page,hash){
 if(!hash||!page.visible)return null;
 const match=page.items.find(i=>"#"+i.section+"-"+i.key===hash);
 return match&&visitorItems(page,match.section).includes(match)?match:null;
}

// A restored browser snapshot may predate a visibility change.
// Only invalidate public views. A page can also quote a now hidden source.
function visibilityChannel(win){
 try{return win.BroadcastChannel?new win.BroadcastChannel("kevser-suhuf-visibility"):null}
 catch{return null}
}
export function invalidateSuhuf(win){
 const channel=visibilityChannel(win);
 if(!channel)return;
 try{channel.postMessage("refresh")}catch{}finally{channel.close()}
}

export function watchSuhuf(handle,events,load,clear){
 const channel=handle?visibilityChannel(events):null;
 let controller;
 function refresh(){
   controller?.abort();
   controller=new AbortController();
   load(controller.signal);
 }
 function suspend(){
   if(controller.signal.aborted)return;
   controller.abort();
   clear();
 }
 function hide(event){
   if(event.persisted)suspend();
 }
 function show(event){
   if(event.persisted&&!events.document?.hidden&&controller.signal.aborted)refresh();
 }
 function visibility(){
   if(events.document.hidden)suspend();
   else if(controller.signal.aborted)refresh();
 }
 if(channel)channel.onmessage=event=>{
   if(event.data!=="refresh"||controller.signal.aborted)return;
   suspend();
   if(!events.document?.hidden)refresh();
 };
 if(handle&&events.document?.hidden){controller=new AbortController();controller.abort()}
 else refresh();
 if(handle){
   events.document?.addEventListener("visibilitychange",visibility);
   events.addEventListener("pagehide",hide);
   events.addEventListener("pageshow",show);
 }
 return ()=>{
   if(channel){channel.onmessage=null;channel.close()}
   controller.abort();
   events.document?.removeEventListener("visibilitychange",visibility);
   events.removeEventListener("pagehide",hide);
   events.removeEventListener("pageshow",show);
 };
}

export function suhufShareLinks(origin,handle,item){
 const link=new URL("/@"+handle,new URL(origin).origin);
 if(item)link.hash=item.section+"-"+item.key;
 const url=link.href;
 const targets=[
   ["WhatsApp","https://wa.me/","text"],
   ["Facebook","https://www.facebook.com/sharer/sharer.php","u"],
   ["X","https://twitter.com/intent/tweet","url"],
   ["Telegram","https://t.me/share/url","url"],
   ["Gmail","https://mail.google.com/mail/?view=cm&fs=1","body"]
 ].map(([label,address,key])=>{
   const target=new URL(address);
   target.searchParams.set(key,url);
   return {label,href:target.href};
 });
 return {url,targets};
}

// The post is already saved. A preview failure must neither restore the old
// excerpt nor make the author retry an otherwise successful save.
export async function currentQuote(db,source){
 if(!source)return {quoted:false,reference:null};
 let reference=null;
 try{
   const {data,error}=await db.rpc("suhuf_quote_preview",{p_post:source});
   if(!error&&data?.key==="p-"+source)reference=data;
 }catch{}
 return {quoted:true,reference};
}

// Only a new quote whose source became unavailable may be rescued this way.
export function independentDraft(draft){
 if(draft?.revision!==0||!draft.quoted||!draft.quoteId||draft.reference!==null)return null;
 const {key,kind,title,body,source,pinned,localFile}=draft;
 return {key,section:"posts",kind,title,body,source,pinned,localFile,
   media:localFile?draft.media:null,published:false,revision:0,quoted:false};
}

export function liveQuote(page,quoteId){
 if(!page||!quoteId)return null;
 const item=sharedTarget(page,"#posts-p-"+quoteId);
 if(!item||item.network||typeof item.body!=="string")return null;
 const chars=Array.from(item.body);
 return {handle:page.handle,excerpt:chars.slice(0,350).join(""),more:chars.length>350};
}

// A rejected source stays unavailable until a freshly loaded preview replaces it.
export function quoteReview(draft,liveReference,rejected){
 const reference=liveReference===undefined?draft.reference:
   liveReference===rejected?null:liveReference;
 const blocked=!!(draft.quoted&&draft.revision===0&&draft.quoteId&&!reference);
 return {reference,blocked,rescue:blocked?independentDraft({...draft,reference:null}):null};
}
