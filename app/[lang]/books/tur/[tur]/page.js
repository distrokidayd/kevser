import Link from "next/link";
import { notFound } from "next/navigation";
import { turYollari } from "../../../../lib/kitapTurleri";
import TurBasligi from "./TurBasligi";
import styles from "../../katalog.module.css";

export default async function KitapTuru({ params }) {
  const { lang, tur } = await params;
  const index = turYollari.indexOf(tur);
  if (index < 0) notFound();
  return <main className={styles.page}><div className={styles.wrap}>
    <header className={styles.hero}><TurBasligi lang={lang} index={index} /></header>
    {index === 0 && <p>Aydın’ın tarih sırasıyla bir araya getirdiği gönderileri, birbirine bağlı dizileri ve açıklamaları bu kitap türünde yer alır.</p>}
    {index === 1 && <>
      <p>Klasik eserlerin özgün dildeki baskıları bu bölümde toplanır.</p>
      <section className={styles.paper}><h2>İlahi Komedya</h2><p>Dante Alighieri · İtalyanca</p>
        <div className={styles.links}><Link href={`/${lang}/books/oku/1000`}>Özgün dilinde oku →</Link><a href="/eserler/1000.epub" download>EPUB indir</a></div>
      </section>
      <p>Platon’un Eski Yunanca eserleri ve Ömer Hayyam’ın Farsça rubaileri için özgün dilde baskılar henüz eklenmedi.</p>
      <Link href={`/${lang}/books`}>Katalogdaki diğer baskılar →</Link>
    </>}
    {index === 2 && <p>Bu bölüme henüz kitap eklenmedi.</p>}
  </div></main>;
}
