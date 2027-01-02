import {houses} from "../../lib/houseServer";
import {houseBooks,publisherShelf} from "../../lib/house.mjs";
import {popularEdition} from "../../lib/popularLibrary.mjs";
import Katalog from "./Katalog";
import books from "../../lib/klasikler.json";
import samples from "../../lib/popularSamples.json";
import {classicDb,classicEditions} from "../../lib/classicServer";
import {workUrl,workPaths} from "../../lib/classicLabels";
import {artwork,figures,credit} from "../../lib/discussionShelf.mjs";

export const dynamic="force-dynamic";

async function shelfStats(slugs){
  const db=classicDb();
  const {data,error}=await db.from("books")
    .select("slug,created_at,contributions(count),book_selection_rounds(edition,book_selection_entries(count))")
    .in("slug",slugs).eq("contributions.status","active").eq("contributions.type","commentary");
  if(error||!data)return new Map();
  return new Map(data.map(b=>{
    const rounds=b.book_selection_rounds||[];
    const number=Math.max(1,...rounds.map(r=>r.edition));
    const count=number===1?b.contributions?.[0]?.count??0:
      rounds.reduce((sum,r)=>sum+(r.book_selection_entries?.[0]?.count??0),0);
    return [b.slug,{number,count,date:Date.parse(b.created_at)||0}];
  }));
}

export default async function BooksPage({params,searchParams}){
  const {lang}=await params;
  const preview=process.env.VERCEL_ENV==="preview";
  const [editions,stats]=await Promise.all([classicEditions(),shelfStats(Object.values(workPaths).map(p=>p.join("-"))).catch(()=>new Map())]);
  const catalog=books.flatMap(({id,title,author},index)=>{
    const versions=editions.filter(v=>v.work_id===id).map(v=>({
      id:v.id,href:workUrl(lang,id,v.language,v.id),language:v.language,original:v.is_original,credit:credit(id,v)
    }));
    if(!versions.length)return [];
    const art=artwork.indexOf(id);
    return [{id,title,author,versions,art,publisher:"kevser",type:"classic",date:index,
      ...figures(stats.get(workPaths[id].join("-")))}];
  });
  if(preview&&lang==="tr")samples.forEach((row,index)=>{
    const [title,author]=row,art=artwork.indexOf(row[8]);
    const {id,language,href}=popularEdition(row,samples);
    catalog.push({id,title,author,art,publisher:"kevser",type:"popular",date:books.length+index,
      number:1,count:0,versions:[{id,language,original:!row[9],credit:row[9]?"Örnek baskı":"Özgün metin",href}]});
  });
  const list=await houses().catch(()=>null);
  const extra=(list||[]).flatMap(h=>houseBooks(h,lang));
  for(const book of await publisherShelf(extra,shelfStats))catalog.push(book);
  const scope=(await searchParams)?.yayinevi;
  return <Katalog key={String(scope)} lang={lang} books={catalog} unavailable={!list}
    houses={(list||[]).map(({id,name})=>({id,name}))} initial={scope}/>;
}
