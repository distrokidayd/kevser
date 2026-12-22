import {popularEdition} from "../../../../../lib/popularLibrary.mjs";
import {matchesBookEdition,pinEdition,resolveEdition,editionDetail} from "../../../../../lib/editionReturn.mjs";
import {notFound} from "next/navigation";
import {previewSealsOnly} from "../../../../../lib/sealPreview.mjs";
import BookDiscussionPage from "../../../../../components/BookDiscussionPage";
import EditionPanel from "../../../../../components/EditionPanel";
import books from "../../../../../lib/klasikler.json";
import {workUrl,workPaths,languageNames} from "../../../../../lib/classicLabels";
import {editionMembers} from "../../../../../lib/editionMembers.mjs";
import {classicDb,classicEditions} from "../../../../../lib/classicServer";
import samples from "../../../../../lib/popularSamples.json";
import PopularSample from "../../../../../components/PopularSample";

export const dynamic="force-dynamic";
export default async function EditionPage({params,searchParams}){
 const {lang,author,work,language}=await params;
 const book=books.find(b=>workPaths[b.id][0]===author && workPaths[b.id][1]===work);
 if(!book){
   const sample=process.env.VERCEL_ENV==="preview" && lang==="tr" &&
     samples.find(item=>item[7]===author && item[8]===work && (item[9]||"tr")===language);
   if(!sample)notFound();
   return <BookDiscussionPage key={work+"-"+language} sample={sample} trialVotes showMedia
     editionKey={popularEdition(sample,samples).id} showTranslations={(await searchParams).sekme==="ceviriler"}
     author={sample[1]} title={sample[0]} bookSlug={author+"-"+work}
     languageLabel={(languageNames[language]||language)+" · "+sample[2]+" · Örnek baskı"}
     editionPanel={<PopularSample sample={sample}/>}/>;
 }
 const editions=await classicEditions(book.id);
 const query=await searchParams;
 const edition=resolveEdition(editions,book.id,language,query.baski);
 if(!edition){
   if(!matchesBookEdition(book.id,language,query.baski))notFound();
   return <main style={{maxWidth:680,margin:"8vh auto",padding:"clamp(20px,5vw,48px)",background:"#fff9ed",color:"#102e3e",borderRadius:18,overflowWrap:"anywhere"}}>
     <p>{book.author} · {book.title}</p>
     <h1>Bu baskıya şu anda ulaşılamıyor</h1>
     <p>Baskı kodu <bdi>{query.baski}</bdi></p>
     <p>Bu baskıya ait taslaklar başka bir baskıya aktarılmadı. Aynı tarayıcıda kitaplığınıza dönüp daha sonra yeniden deneyebilirsiniz.</p>
     <a href={"/"+encodeURIComponent(lang)+"/profile?sekme=kitaplik"}>Kitaplığıma dön</a>
     {!!editions.length&&<><h2>Diğer baskılar</h2>
       <ul>{editions.map(ed=><li key={ed.id} style={{marginBlock:12}}>
         <a href={pinEdition(workUrl(lang,book.id,ed.language,ed.id),ed.id)}>
           {languageNames[ed.language]||ed.language} · {ed.is_original?"Özgün baskı":"Çeviri"} · {ed.id}
         </a>
       </li>)}</ul></>}
   </main>;
 }

 const credits=process.env.KEVSER_READER_RELATIONS==="enabled"&&process.env.KEVSER_EDITION_CREDITS==="enabled"
   ?await editionMembers(classicDb(),edition,book):{};
 return <BookDiscussionPage credits={credits} trialVotes={previewSealsOnly(process.env)} showMedia={process.env.VERCEL_ENV==="preview"} relations={process.env.KEVSER_READER_RELATIONS==="enabled"} editions={editions} key={edition.id} editionKey={edition.id} showTranslations={query.sekme==="ceviriler"} author={book.author} title={book.title} bookSlug={author+"-"+work} languageLabel={(languageNames[language]||language)+(edition.is_original?" · Özgün baskı":" · Çeviri")+editionDetail(editions,edition)} editionPanel={<EditionPanel resume={query.islem==="kitaplik"} lang={lang} edition={edition} editions={editions}/>}/>;
}
