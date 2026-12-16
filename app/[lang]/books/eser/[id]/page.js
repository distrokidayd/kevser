import {notFound,redirect} from "next/navigation";
import {classicEditions} from "../../../../lib/classicServer";
import {workUrl,workPaths} from "../../../../lib/classicLabels";
import {publicationHash} from "../../../../lib/publication.mjs";
export const dynamic="force-dynamic";
export default async function WorkPage({params,searchParams}){
 const {lang,id}=await params;
 if(!workPaths[id])notFound();
 const editions=await classicEditions(id);
 const selected=(await searchParams).baski;
 const edition=selected?editions.find(e=>e.id===selected):editions.find(e=>e.is_original)||editions[0];
 if(!edition)notFound();
 redirect(workUrl(lang,id,edition.language)+publicationHash((await searchParams).yayin));
}
