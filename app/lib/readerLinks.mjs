import {pinEdition,editionSection} from "./editionReturn.mjs";
import {publicationHash,archiveFilter} from "./publication.mjs";

export function validAnchor(id){
 return typeof id==="string"&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id);
}
export function sourceLink(lang,workId,row){
 const params=new URLSearchParams();
 if(row.origin)params.set("baski",row.origin);
 if(publicationHash(String(row.edition)))params.set("yayin",String(row.edition));
 if(validAnchor(row.id))params.set("katki",row.id);
 return "/"+encodeURIComponent(lang)+"/books/eser/"+encodeURIComponent(workId)+"?"+params;
}
export function contributionSuffix({katki,yayin,filtre}){
 const published=publicationHash(yayin);
 if(!validAnchor(katki))return publicationHash(yayin,filtre==="benim");
 return (published?"?yayin="+yayin:"")+"#okur-katkisi-"+katki.toLowerCase();
}
export function findContribution(hash,search,rows,published){
 const prefix="#okur-katkisi-";
 if(!hash.startsWith(prefix))return null;
 const id=hash.slice(prefix.length);
 if(!validAnchor(id))return null;
 const issue=new URLSearchParams(search).get("yayin");
 const visible=issue?published.filter(r=>String(r.edition)===issue):[...rows,...published];
 const index=visible.findIndex(r=>r.id===id&&r.status==="active");
 if(index<0)return {missing:true};
 const row=visible[index];
 if(!row.edition)return {row,offset:Math.floor(index/3)*3};
 return {row,parent:{list:published.filter(r=>r.edition===row.edition),title:row.edition+". baskı"}};
}

export function readerDestination(path,edition,params){
 const target=pinEdition(path,edition);
 const suffix=contributionSuffix(params);
 return suffix.startsWith("?")?editionSection(target,suffix):target+suffix;
}

export function originDiscussion(row,currentId,editions,lang,workUrl){
 if(!row?.origin||row.origin===currentId||!validAnchor(row.id))return null;
 const current=editions?.find(e=>e.id===currentId);
 const origin=editions?.find(e=>e.id===row.origin);
 if(!current?.work_id||origin?.work_id!==current.work_id)return null;
 const path=workUrl(lang,origin.work_id,origin.language,origin.id);
 return readerDestination(path,origin.id,{katki:row.id,yayin:String(row.edition)});
}

export function archiveContext(hash,search){
 const filter=archiveFilter(hash);
 if(filter)return filter;
 const prefix="#okur-katkisi-";
 if(!hash.startsWith(prefix))return null;
 const katki=hash.slice(prefix.length);
 const values=new URLSearchParams(search).getAll("yayin");
 if(!validAnchor(katki)||values.length!==1||!publicationHash(values[0]))return null;
 return {katki,yayin:values[0]};
}
