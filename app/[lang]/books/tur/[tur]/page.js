import {headers} from "next/headers";
import IllustratedCatalog from "../../../../components/IllustratedCatalog";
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
  if(index===1 || (index===2 && process.env.VERCEL_ENV==="preview" && lang==="tr")){
    return <IllustratedCatalog key={tur} popular={index===2} lang={lang}
      editions={index===1?await classicEditions():[]}
      localLanguage={countryLanguage((await headers()).get("x-vercel-ip-country"))}>
      <TurBasligi lang={lang} index={index}/>
    </IllustratedCatalog>;
  }
  if (process.env.VERCEL_ENV === "preview" && lang === "tr" && index === 0) {
    return <CatalogPreview key={tur} src={`/tr/books/tur/${tur}/taslak`}
      title="İbrahim Milleti Suhufları" note="Takvim önizlemesi · Aydın · @saatinoglu" />;
  }
  return <main className={styles.page}><div className={styles.wrap}>
    <header className={styles.hero}><TurBasligi lang={lang} index={index} /></header>
    {index === 0 && <p>Aydın’ın tarih sırasıyla bir araya getirdiği gönderileri, birbirine bağlı dizileri ve açıklamaları bu kitap türünde yer alır.</p>}
    {index === 2 && <p>Bu bölüme henüz kitap eklenmedi.</p>}
  </div></main>;
}
