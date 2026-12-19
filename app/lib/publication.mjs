export function publicationLink(type,paths,lang){
  const match=typeof type==="string"&&/^publication:([a-z0-9-]+):([1-9]\d{0,8})$/.exec(type);
  if(!match||Number(match[2])<2||!/^([a-z]{2})$/.test(lang))return null;
  const work=Object.keys(paths).find(id=>paths[id].join("-")===match[1]);
  return work?"/"+lang+"/books/eser/"+encodeURIComponent(work)+"?yayin="+match[2]:null;
}

export function publicationHash(number){
  return typeof number==="string"&&/^[1-9]\d{0,8}$/.test(number)&&Number(number)>=2?"#yayinda-"+number:"";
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
