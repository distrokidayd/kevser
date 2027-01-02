import Link from "next/link";
import {pinEdition} from "../lib/editionReturn.mjs";

export default function BookSections({showTranslations,className,recording,editionId}){
  const target=showTranslations?"katkilar":"ceviriler";
  const href=pinEdition("?sekme="+target,editionId)+"#kitap-bolumleri";
  function tab(name,label){
    if(name!==target)return <a aria-current="page" href="#kitap-bolumleri">{label}</a>;
    if(recording)return <a href={href} target="_blank" rel="noopener noreferrer">{label} ↗</a>;
    return <Link prefetch={false} href={href}>{label}</Link>;
  }
  return <nav aria-label="Kitap bölümleri" id="kitap-bolumleri" className={className}
    style={{display:"flex",flexWrap:"wrap",gap:20,margin:"18px 0"}}>
    {tab("katkilar","Katkılar")}
    {tab("ceviriler","Çeviriler")}
    {recording?<small>Kayıt sürerken diğer bölüm yeni sekmede açılır.</small>:
      <a style={{marginInlineStart:"auto",fontSize:14}} href={href} target="_blank" rel="noopener noreferrer">
        {showTranslations?"Katkıları":"Çevirileri"} yeni sekmede aç ↗
      </a>}
  </nav>;
}
