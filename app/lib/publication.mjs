export function publisherBookRef(slug){
  if(typeof slug!=="string")return null;
  const match=/^pub-([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})-([a-f0-9]{32})$/.exec(slug);
  return match?{house:match[1],book:match[2]}:null;
}
export function publicationLink(type,paths,lang){
  const match=typeof type==="string"&&/^publication:([a-z0-9-]+):([1-9]\d{0,8})$/.exec(type);
  if(!match||Number(match[2])<2||!/^([a-z]{2})$/.test(lang))return null;
  const publisher=publisherBookRef(match[1]);
  if(publisher)return "/"+lang+"/publishers/"+publisher.house+"/"+publisher.book+publicationHash(match[2],true);
  const work=Object.keys(paths).find(id=>paths[id].join("-")===match[1]);
  return work?"/"+lang+"/books/eser/"+encodeURIComponent(work)+"?yayin="+match[2]+"&filtre=benim":null;
}

export function publicationHash(number,personal=false){
  return typeof number==="string"&&/^[1-9]\d{0,8}$/.test(number)&&Number(number)>=2?(personal?"#katkilarim-":"#yayinda-")+number:"";
}

export function publicName(profile){
  const name=profile?.username?.trim();
  // Old profiles may use the mailbox name as an automatic fallback.
  if(!name||name==="kevser_user"||name.includes("@")||
     name.toLowerCase()===profile.email?.split("@")[0].toLowerCase())return null;
  return name;
}

export function publicationMatches(row,issue,phrase,own,member){
  if(issue&&String(row.edition)!==issue)return false;
  if(own&&(!member||member!==row.user_id))return false;
  return [row.author,row.content].some(value=>(value||"").toLocaleLowerCase("tr").includes(phrase.trim().toLocaleLowerCase("tr")));
}

export function archiveFilter(hash){
  const personal=hash.startsWith("#katkilarim-");
  const number=hash.slice(hash.indexOf("-")+1);
  if(!hash||publicationHash(number,personal)!==hash)return null;
  return personal?{yayin:number,filtre:"benim"}:{yayin:number};
}

export function archiveView(hash,signedIn){
  const filter=archiveFilter(hash);
  if(!filter)return null;
  const personal=filter.filtre==="benim";
  return {issue:filter.yayin,onlyMine:personal&&!!signedIn,inviteSignIn:personal&&!signedIn};
}
