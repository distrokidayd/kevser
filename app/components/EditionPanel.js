"use client";
import Link from "next/link";
import ClassicActions from "./ClassicActions";
import useClassicLibrary from "./useClassicLibrary";
import {priceText,workUrl,languageNames} from "../lib/classicLabels";
import styles from "./classicShelf.module.css";
export default function EditionPanel({lang,edition,editions,resume}){
 const library=useClassicLibrary();
 return <div><strong>{edition.price_kurus?priceText(edition.price_kurus):"Ücretsiz"}</strong><nav aria-label="Baskı dilleri" className={styles.pills}>{[...editions].sort((a,b)=>Number(b.is_original)-Number(a.is_original)).map(e=><Link key={e.id} aria-current={edition.id===e.id?"page":undefined} href={workUrl(lang,e.work_id,e.language)}>{languageNames[e.language]||e.language}</Link>)}</nav>
 <ClassicActions lang={lang} edition={edition} library={library} priceShown detail resume={resume}/>
 {edition.source_kind==="catalog"&&<a href={"/api/classic-access/"+edition.id+"?download=1"}>EPUB indir</a>}</div>;
}
