export const networks={x:"X",youtube:"YouTube",facebook:"Facebook",reddit:"Reddit"};
export const modes={only:"Yalnızca kendi sekmesinde göster",both:"Kendi sekmesinde ve Suhuf ana akışında göster",draft:"Önce taslaklara getir, ben onaylayınca yayımla"};
const hosts={x:["x.com","twitter.com"],youtube:["youtube.com","youtu.be"],facebook:["facebook.com","fb.watch"],reddit:["reddit.com","redd.it"]};
export function importFields(data){
 const {network,link,title="",body="",externalId,visibility}=data||{};
 if(typeof network!=="string"||!Object.hasOwn(hosts,network)||typeof link!=="string"||link.length>2048||
 typeof title!=="string"||title.length>500||typeof body!=="string"||body.length>20000||
 [title,body,link].some(t=>t.includes("\0")))return null;
 let url;
 try{url=new URL(link)}catch{return null}
 if(url.protocol!=="https:"||url.username||url.password||url.port||!hosts[network].some(h=>url.hostname===h||url.hostname.endsWith("."+h)))return null;
 url.hash="";
 for(const key of [...url.searchParams.keys()])if(/^utm_|^(si|fbclid)$/i.test(key))url.searchParams.delete(key);
 const id=externalId||url.href;
 if(typeof id!=="string"||!id.trim()||id.length>512||id.includes("\0"))return null;
 return {p_network:network,p_link:url.href,p_title:title,p_body:body,p_external:id.trim(),p_public:visibility==="public"};
}
export function videoId(network,link){
 if(network!=="youtube")return null;
 let url;
 try{url=new URL(link)}catch{return null}
 if(url.protocol!=="https:"||url.username||url.password||url.port)return null;
 const path=url.pathname.split("/");
 let id;
 if(url.hostname==="youtu.be"&&path.length===2)id=path[1];
 if(["youtube.com","www.youtube.com","m.youtube.com"].includes(url.hostname)){
   if(url.pathname==="/watch")id=url.searchParams.get("v");
   else if(path.length===3&&["shorts","live","embed"].includes(path[1]))id=path[2];
 }
 return /^[a-zA-Z0-9_-]{11}$/.test(id||"")?id:null;
}
export function importTemplate(network){
 if(!Object.hasOwn(networks,network))return "";
 return JSON.stringify({network,link:"GÖNDERİ_BAĞLANTISI",title:"BAŞLIK",body:"METİN",visibility:"review"},null,2);
}
export function sourceItems(items,network,filter){
 return items.filter(i=>i.section===network&&i.network===network&&
   (filter==="all"||filter==="draft"&&i.placement==="draft"||filter==="sent"&&["both","only"].includes(i.placement)));
}

export function mergeImports(current,incoming,network){
 const fromSource=i=>i.network===network&&(i.section===network||i.section==="posts");
 return [...incoming.filter(fromSource),...current.filter(i=>!fromSource(i))];
}
export function changeImport(current,item,placement){
 const rest=current.filter(i=>i.key!==item.key||i.network!==item.network);
 if(placement!=="removed"){
   const next={...item,placement,published:placement!=="draft"};
   rest.push(next);
   if(placement==="both")rest.push({...next,section:"posts"});
 }
 return rest;
}

export function placementPreview(page,network,mode,isPublic){
 if(!Object.hasOwn(networks,network)||!Object.hasOwn(modes,mode))return [];
 if(!isPublic||mode==="draft")return ["draft"];
 if(!page.visible||!page.tabs.includes(network))return [];
 return page.tabs.filter(tab=>tab===network||(mode==="both"&&tab==="posts"));
}

export function sourceSession(viewer,userId){
 return typeof userId==="string"&&userId.length>0&&viewer===userId;
}

export function importExample(page,network,mode,isPublic,decision){
 const placement=decision??(isPublic?mode:"draft");
 return {placement,visibleIn:placementPreview(page,network,placement,true)};
}

export function savedImportVisibility(page,item){
 if(item.placement==="draft"||item.published!==true)return "Taslak · Yalnızca siz görebilirsiniz.";
 if(!page.visible)return "Suhuf sayfanız gizli.";
 if(page.hidden?.includes(item.key))return "Bu gönderi ziyaretçilerden gizlendi.";
 if(!page.tabs.includes(item.network))return "Kaynak sekmesi gizli. Gönderi ana akışta da görünmez.";
 const tabs=placementPreview(page,item.network,item.placement,true);
 if(!tabs.length)return "Ziyaretçilere kapalı.";
 return "Görüneceği yerler · "+tabs.map(tab=>tab==="posts"?"Suhuf ana akışı":networks[tab]+" sekmesi").join(" ve ");
}
