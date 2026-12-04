import {notFound} from "next/navigation";
import ClassicShelf from "../../../../components/ClassicShelf";
import {classicEditions} from "../../../../lib/classicServer";
import books from "../../../../lib/klasikler.json";
import styles from "../../katalog.module.css";
export const dynamic="force-dynamic";
export default async function WorkPage({params,searchParams}){
 const {lang,id}=await params;
 const book=books.find(b=>b.id===id);
 if(!book)notFound();
 const editions=await classicEditions(id);
 return <main className={styles.page}><div className={styles.wrap}><a href={"/"+lang+"/books/tur/klasikler"}>← Klasikler</a><h1>{book.title}</h1><ClassicShelf editions={editions} lang={lang} workId={id} initial={(await searchParams).baski}/></div></main>
}
