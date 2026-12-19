import {classicDb} from "../../../../lib/classicServer";
import {catalogReaderBook} from "../../../../lib/passageDraft.mjs";
import {notFound} from "next/navigation";
import books from "../../../../lib/klasikler.json";
import Okur from "./Okur";
export default async function Page({params,searchParams}){
  const {id,lang}=await params;
  let book=books.find(b=>b.id===id);
  const {baski}=await searchParams;
  if(baski!==undefined){
    if(!book||typeof baski!=="string"||!baski)notFound();
    const {data,error}=await classicDb().from("classic_editions")
      .select("id,work_id,language,source_kind,source_ref,price_kurus").eq("id",baski).maybeSingle();
    if(error)throw Error("Baskı doğrulanamadı.");
    book=catalogReaderBook(books,id,data);
  }
  if(!book)notFound();
  return <Okur key={book.editionId||id} book={book} lang={lang}/>;
}
