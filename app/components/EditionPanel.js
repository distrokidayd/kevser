"use client";
import {editionDetail} from "../lib/editionReturn.mjs";
import {classicOffer} from "../lib/classicTrial.mjs";
import Link from "next/link";
import ClassicActions from "./ClassicActions";
import useClassicLibrary from "./useClassicLibrary";
import {priceText,workUrl,languageNames} from "../lib/classicLabels";
import styles from "./classicShelf.module.css";
export default function EditionPanel({lang,edition,editions,resume}){
 const library=useClassicLibrary();
 const state=classicOffer(edition,library,priceText);
 return <div><strong>{state.label}</strong><nav aria-label="Baskı dilleri" className={styles.pills}>{[...editions].sort((a,b)=>Number(b.is_original)-Number(a.is_original)).map(e=><Link key={e.id} aria-current={edition.id===e.id?"page":undefined} href={workUrl(lang,e.work_id,e.language,e.id)}>{languageNames[e.language]||e.language}{editionDetail(editions,e)}</Link>)}</nav>
 <ClassicActions lang={lang} edition={edition} library={library} priceShown detail resume={resume}/>
 {state.owned&&<small>Kitaplık kaydı okuma erişimi sağlar. Katkı ve dört kat oy hakkı için kitabın mührü doğrulanır.</small>}
 {state.download&&<a href={"/api/classic-access/"+edition.id+"?download=1"}>EPUB indir</a>}</div>;
}
