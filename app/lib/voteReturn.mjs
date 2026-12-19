const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;

// Keep the direction, points and account out of the return URL.
export function voteReturnPath(path,id){
  if(!uuid.test(id)||!/^\/(?:[a-z]{2}\/)?books\/[a-z0-9-]+\/[a-z0-9-]+(?:\/[a-z-]+)?\/?$/.test(path))return null;
  return path+"?sekme=katkilar#oy-"+id;
}

export function voteTarget(hash){
  const id=hash.startsWith("#oy-")?hash.slice(4):"";
  return uuid.test(id)?id:null;
}

export function sameVoter(member,body){
  return !!member&&member===body?.member;
}
