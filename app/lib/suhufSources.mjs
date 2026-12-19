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
