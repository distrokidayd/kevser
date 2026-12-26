"use client";
import {useEffect,useState} from "react";
import {archiveContext,readerDestination} from "../lib/readerLinks.mjs";
import {editionDetail} from "../lib/editionReturn.mjs";
import {classicOffer} from "../lib/classicTrial.mjs";
import Link from "next/link";
import ClassicActions from "./ClassicActions";
import useClassicLibrary from "./useClassicLibrary";
import {priceText,workUrl,languageNames} from "../lib/classicLabels";
import styles from "./classicShelf.module.css";
export default function EditionPanel({lang,edition,editions,resume}){
 const [archive,setArchive]=useState(null);
 useEffect(()=>{
   const sync=()=>setArchive(archiveContext(location.hash,location.search));
   sync();
   window.addEventListener("hashchange",sync);
   window.addEventListener("popstate",sync);
   return ()=>{
     window.removeEventListener("hashchange",sync);
     window.removeEventListener("popstate",sync);
   };
 },[edition.id]);
 function editionHref(e){
   const url=workUrl(lang,e.work_id,e.language,e.id);
   return archive&&e.work_id===edition.work_id?readerDestination(url,e.id,archive):url;
 }
 const library=useClassicLibrary();
 const state=classicOffer(edition,library,priceText);
 return <div><strong>{state.label}</strong><nav aria-label="Baskı dilleri" className={styles.pills}>{[...editions].sort((a,b)=>Number(b.is_original)-Number(a.is_original)).map(e=><Link key={e.id} aria-current={edition.id===e.id?"page":undefined} href={editionHref(e)}>{languageNames[e.language]||e.language}{editionDetail(editions,e)}</Link>)}</nav>
 <ClassicActions lang={lang} edition={edition} library={library} priceShown detail resume={resume}/>
 {state.owned&&<small>Kitaplık kaydı okuma erişimi sağlar. Katkı ve dört kat oy hakkı için kitabın mührü doğrulanır.</small>}
 {state.download&&<a href={"/api/classic-access/"+edition.id+"?download=1"}>EPUB indir</a>}</div>;
}
