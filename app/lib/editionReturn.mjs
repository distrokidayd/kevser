// Keep a specific selection even if the default translation changes during sign-in.
export function pinEdition(path,id){
  if(!id)return path;
  const [base,query]=path.split("?");
  const params=new URLSearchParams(query);
  params.set("baski",id);
  return base+"?"+params.toString();
}

export function editionReturn(path){
  return path+(path.includes("?")?"&":"?")+"islem=kitaplik#baski-secimi";
}

export function selectionMessage({owned,pending,paid,loading,error}){
  if(error)return "Kitaplığınız kontrol edilemedi. Yeniden deneyin.";
  if(loading)return "Kitaplığınız kontrol ediliyor…";
  if(owned)return "Bu baskı zaten kitaplığınızda.";
  if(pending)return "Bu baskı satın alınmayı bekliyor. Ödeme yapılmadı.";
  return paid
    ? "Baskıyı ve fiyatı kontrol edip kitaplığınıza ekleyin. Bu adımda ödeme yapılmaz."
    : "Bu ücretsiz baskıyı kitaplığınıza eklemek için seçiminizi onaylayın.";
}

export function editionSuffix(work,language,id){
 return id==null||id===work+"-"+language?"":"?baski="+encodeURIComponent(id);
}

export function resolveEdition(rows,work,language,id){
 const matching=rows.filter(row=>row.work_id===work&&row.language===language);
 if(id!==undefined)return typeof id==="string"&&id?matching.find(row=>row.id===id):undefined;
 return matching.find(row=>row.id===work+"-"+language)||
   matching.sort((a,b)=>Number(b.is_original)-Number(a.is_original)||(a.id<b.id?-1:1))[0];
}

export function editionDetail(rows,row){
 if(!rows.some(other=>other.id!==row.id&&other.language===row.language&&other.work_id===row.work_id))return "";
 return " · "+(row.translator||row.id);
}

export function editionSection(path,suffix){
 return path+(path.includes("?")?"&":"?")+suffix.replace(/^\?/,"");
}

export function matchesBookEdition(work,language,id){
 return typeof id==="string"&&/^\d+-[a-z]{2,3}(?:-[a-z0-9]{1,32})*$/.test(id)&&
   (id===work+"-"+language||id.startsWith(work+"-"+language+"-"));
}
