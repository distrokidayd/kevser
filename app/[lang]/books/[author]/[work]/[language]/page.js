import {notFound} from "next/navigation";
import BookDiscussionPage from "../../../../../components/BookDiscussionPage";
import EditionPanel from "../../../../../components/EditionPanel";
import books from "../../../../../lib/klasikler.json";
import {workPaths,languageNames} from "../../../../../lib/classicLabels";
import {classicEditions} from "../../../../../lib/classicServer";

export const dynamic="force-dynamic";
export default async function EditionPage({params,searchParams}){
 const {lang,author,work,language}=await params;
 const book=books.find(b=>workPaths[b.id][0]===author && workPaths[b.id][1]===work);
 if(!book)notFound();
 const editions=await classicEditions(book.id);
 const edition=editions.find(e=>e.language===language);
 if(!edition)notFound();
 return <BookDiscussionPage showMedia={process.env.VERCEL_ENV==="preview"} key={edition.id} editionKey={edition.id} showTranslations={(await searchParams).sekme==="ceviriler"} author={book.author} title={book.title} bookSlug={author+"-"+work} languageLabel={(languageNames[language]||language)+(edition.is_original?" · Özgün baskı":" · Çeviri")} editionPanel={<EditionPanel lang={lang} edition={edition} editions={editions}/>}/>;
}
