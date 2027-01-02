import {pinEdition,editionSection} from "../lib/editionReturn.mjs";
import {workPaths,workUrl} from "../lib/classicLabels";
import {copySections,editionCode} from "../lib/librarySearch.mjs";
import {publisherBookRef} from "../lib/publication.mjs";

export default function CopyLinks({lang,copy,label,styles}){
  const {workId,language}=copy;
  const publisher=copy.verified&&publisherBookRef(copy.book_slug);
  if(publisher)return <a href={"/"+lang+"/publishers/"+publisher.house+"/"+publisher.book} style={styles.linkButton}>{label||"Kitap sayfasına git"}</a>;
  if(!copy.editionId||!language||!Object.hasOwn(workPaths,workId))
    return <span style={styles.mutedSmall}>Baskı eşleşmesi doğrulanamadı.</span>;
  const path=pinEdition(workUrl(lang,workId,language,copy.editionId),copy.editionId);
  return <div style={styles.actionRow}>
    {copy.verified&&editionCode(copy)&&<small style={{overflowWrap:"anywhere"}}>Baskı kodu <bdi>{editionCode(copy)}</bdi></small>}
    <a href={path} style={styles.linkButton}>{label||"Kitap sayfasına git"}</a>
    {copySections(copy).map(({name,suffix})=>
      <a key={name} href={editionSection(path,suffix)} style={styles.linkButton}>{name}</a>)}
  </div>;
}
