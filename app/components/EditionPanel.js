"use client";
import Link from "next/link";
import ClassicActions from "./ClassicActions";
import useClassicLibrary from "./useClassicLibrary";
import {workUrl,languageNames} from "../lib/classicLabels";
import styles from "./classicShelf.module.css";
export default function EditionPanel({lang,edition,editions}){
 const library=useClassicLibrary();
 return <div><nav aria-label="Baskı dilleri" className={styles.pills}>{[...editions].sort((a,b)=>Number(b.is_original)-Number(a.is_original)).map(e=><Link key={e.id} aria-current={edition.id===e.id?"page":undefined} href={workUrl(lang,e.work_id,e.language)}>{languageNames[e.language]||e.language}</Link>)}</nav>
 <ClassicActions lang={lang} edition={edition} status={library.statuses[edition.id]} onChange={library.reload} detail/>
 {edition.source_kind==="catalog"&&<a href={"/api/classic-access/"+edition.id+"?download=1"}>EPUB indir</a>}</div>;
}
