import {publisherBookRef} from "./publication.mjs";
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;

// Keep the direction, points and account out of the return URL.
export function voteReturnPath(path,id,edition){
  if(typeof id!=="string"||!uuid.test(id)||typeof path!=="string")return null;
  const publisher=publisherBookRef(edition);
  if(publisher){
    const route=path.match(/^\/[a-z]{2}\/publishers\/([^/]+)\/([^/]+)\/?$/);
    if(!route||route[1]!==publisher.house||route[2]!==publisher.book)return null;
    return path+"?sekme=katkilar#oy-"+id;
  }
  if(!/^\/(?:[a-z]{2}\/)?books\/[a-z0-9-]+\/[a-z0-9-]+(?:\/[a-z-]+)?\/?$/.test(path))return null;
  const query=new URLSearchParams();
  if(edition!=null){
    if(typeof edition!=="string"||!/^\d+-[a-z]{2,3}(?:-[a-z0-9]{1,32})*$/.test(edition))return null;
    const language=edition.split("-")[1];
    const parts=path.split("/books/")[1].split("/").filter(Boolean);
    if(parts.length===3){
      if(parts[2]!==language)return null;
      query.set("baski",edition);
    }
  }
  query.set("sekme","katkilar");
  return path+"?"+query.toString()+"#oy-"+id;
}

export function voteTarget(hash){
  const id=hash.startsWith("#oy-")?hash.slice(4):"";
  return uuid.test(id)?id:null;
}

export function sameVoter(member,body){
  return !!member&&member===body?.member;
}
