export default function BookSections({showTranslations,className}){
  return <nav aria-label="Kitap bölümleri" id="kitap-bolumleri" className={className}
    style={{display:"flex",gap:20,margin:"18px 0"}}>
    <a aria-current={!showTranslations?"page":undefined} href="?sekme=katkilar#kitap-bolumleri">Katkılar</a>
    <a aria-current={showTranslations?"page":undefined} href="?sekme=ceviriler#kitap-bolumleri">Çeviriler</a>
  </nav>;
}
