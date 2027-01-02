import {notFound} from "next/navigation";
import {houses} from "../../../../lib/houseServer";
import {languageNames} from "../../../../lib/languageNames.mjs";
import BookDiscussionPage from "../../../../components/BookDiscussionPage";
import {previewSealsOnly} from "../../../../lib/sealPreview.mjs";
export const dynamic="force-dynamic";
export default async function Page({params,searchParams}){
 const {lang,house,book}=await params;
 const [h]=await houses(house);
 const b=h?.books.find(x=>x.id===book);
 if(!b)notFound();
 const slug="pub-"+house+"-"+book;
 return <BookDiscussionPage key={slug} title={b.title} author={b.author} editionKey={slug} bookSlug={slug}
 trialVotes={previewSealsOnly(process.env)} showMedia={process.env.VERCEL_ENV==="preview"} relations={process.env.KEVSER_READER_RELATIONS==="enabled"}
 showTranslations={(await searchParams).sekme==="ceviriler"}
 languageLabel={[languageNames[b.language]||b.language,b.genre,b.number+". baskı",b.translator&&"Çev. "+b.translator].filter(Boolean).join(" · ")}
 editionPanel={<a href={"/"+lang+"/publishers/"+house}>{h.name} →</a>}/>;
}
