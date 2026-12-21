// Preserve Postgres microseconds. Parsing through Date would skip tied rows.
const cursorPattern=/^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d:\d\d))~([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/i;
const limit=30;
export async function translationBatch(db,slug,edition,cursor){
 const after=cursor===null?null:cursorPattern.exec(cursor);
 if(cursor!==null&&!after)return null;
 let query=db.from("contributions").select("id,created_at,content,books!inner(slug)")
   .eq("books.slug",slug).eq("type","translation").eq("status","active");
 if(after)query=query.or("created_at.lt."+after[1]+",and(created_at.eq."+after[1]+",id.lt."+after[2]+")");
 const {data,error}=await query.order("created_at",{ascending:false}).order("id",{ascending:false}).limit(limit);
 if(error)throw error;
 const items=[];
 for(const row of data){
   let entry;
   try{entry=JSON.parse(row.content)}catch{continue}
   if(entry?.edition!==edition||entry.local||!["source","section","translation","language"].every(k=>typeof entry[k]==="string"&&entry[k].trim()))continue;
   const {source,section,translation,language}=entry;
   items.push({id:row.id,edition,source,section,translation,language});
 }
 // Even if none belong to this edition, advance past the scanned rows.
 const last=data.at(-1);
 const next=data.length===limit?last.created_at+"~"+last.id:null;
 if(next&&!cursorPattern.test(next))throw Error("cursor");
 return {items,next};
}
