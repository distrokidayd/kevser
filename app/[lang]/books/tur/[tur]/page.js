import {headers} from "next/headers";
import ClassicShelf from "../../../../components/ClassicShelf";
import {classicEditions} from "../../../../lib/classicServer";
import {countryLanguage} from "../../../../lib/classicLabels";
import { notFound } from "next/navigation";
import { turYollari } from "../../../../lib/kitapTurleri";
import TurBasligi from "./TurBasligi";
import CatalogPreview from "./CatalogPreview";
import styles from "../../katalog.module.css";

export default async function KitapTuru({ params }) {
  const { lang, tur } = await params;
  const index = turYollari.indexOf(tur);
  if (index < 0) notFound();
  if (process.env.VERCEL_ENV === "preview" && lang === "tr" && (index === 0 || index === 2)) {
    return <CatalogPreview key={tur} src={`/tr/books/tur/${tur}/taslak`}
      title={index === 0 ? "İbrahim Milleti Suhufları" : "Popüler Kitaplar"}
      note={index === 0 ? "Takvim önizlemesi · Aydın · @saatinoglu" : "Tasarım önizlemesi · Eserler ve fiyatlar örnektir. Gerçek satın alma veya kitaplığa ekleme yapılmaz."} />;
  }
  return <main className={styles.page}><div className={styles.wrap}>
    <header className={styles.hero}><TurBasligi lang={lang} index={index} /></header>
    {index === 0 && <p>Aydın’ın tarih sırasıyla bir araya getirdiği gönderileri, birbirine bağlı dizileri ve açıklamaları bu kitap türünde yer alır.</p>}
    {index === 1 && <ClassicShelf editions={await classicEditions()} lang={lang} localLanguage={countryLanguage((await headers()).get("x-vercel-ip-country"))}/>}
    {index === 2 && <p>Bu bölüme henüz kitap eklenmedi.</p>}
  </div></main>;
}
