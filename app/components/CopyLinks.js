import {editionSection} from "../lib/editionReturn.mjs";
import {workPaths,workUrl} from "../lib/classicLabels";
import {copySections,editionCode} from "../lib/librarySearch.mjs";

export default function CopyLinks({lang,copy,label,styles}){
  const {workId,language}=copy;
  if(!language||!Object.hasOwn(workPaths,workId))
    return <span style={styles.mutedSmall}>Baskı eşleşmesi doğrulanamadı.</span>;
  const path=workUrl(lang,workId,language,copy.editionId);
  return <div style={styles.actionRow}>
    {copy.verified&&editionCode(copy)&&<small style={{overflowWrap:"anywhere"}}>Baskı kodu <bdi>{editionCode(copy)}</bdi></small>}
    <a href={path} style={styles.linkButton}>{label||"Kitap sayfasına git"}</a>
    {copySections(copy).map(({name,suffix})=>
      <a key={name} href={editionSection(path,suffix)} style={styles.linkButton}>{name}</a>)}
  </div>;
}
