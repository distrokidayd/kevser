import Link from "next/link";
import s from "./home.module.css";

const icons = {
  seal:"M8 14 5 22l5-2 2 3 2-3 5 2-3-8 M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0Z M16 9a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z",
  note:"M21 11a9 8 0 0 1-9 8H9l-5 3 1-6a9 8 0 1 1 16-5Z M8 11h.5m3.5 0h.5m3.5 0h.5",
  book:"M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"
};
function Row({id,art,alt,kicker,title,accent,children}) {
  return <section id={id} className={s.row}>
    <img className={s.art} src={"/kevser/"+art+".jpg"} alt={alt} loading={id==="biz"?"eager":"lazy"} />
    <div className={s.copy}>
      <div className={s.kicker}>{kicker}</div>
      {id==="biz"?<h1>{title} <em>{accent}</em></h1>:<h2>{title} <em>{accent}</em></h2>}
      {children}
    </div>
  </section>;
}

export default async function HomePage({params}){
  const {lang}=await params;
  const base="/"+lang;
  const actions=[
    ["seal","Mühür koduyla kitabını ekle","/profile?sekme=kitaplik#muhur-ekle"],
    ["note","Yorumunu veya çevirini paylaş","/books"],
    ["book","Sonraki baskı için oy ver","/books"]
  ];
  return <main className={s.page}>
    <div className={s.spread}>
      <Row id="biz" art="deniz" alt="Açık bir kitabın sayfalarından yükselen dalgalar ve denize düşen bir damla"
        kicker="Biz Kimiz" title="Kevser" accent="Yayın Evi">
        <p>Kevser, farklı dillerdeki eserleri okurlarla, yazarlarla ve yayınevleriyle buluşturan dijital bir yayın platformudur.</p>
        <p>Okurların seçilen yorumları, şerhleri ve tahlilleri kitabın sonraki baskılarında yer alabilir.</p>
        <div className={s.buttons}>
          <Link href={base+"/books/tur/klasikler"}>Klasikleri keşfet <span aria-hidden="true">→</span></Link>
          <Link href={base+"/store"}>Mağazaya git</Link>
        </div>
      </Row>
      <Row id="okuyucu" art="okur" alt="İstanbul Boğazı’na bakan bir kütüphanede kitabına not düşen okur"
        kicker="Okuyucular İçin Kevser" title="Kitap seninle" accent="okunsun.">
        <p>Okuduğun bir esere kendi yorumunu ekle. Başka okurların düşüncelerini keşfet, kitabın bir sonraki baskısına katkıda bulun.</p>
        <ul className={s.actions}>{actions.map(([icon,text,path])=>
          <li key={icon}><Link href={base+path}><svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
            <path d={icons[icon]} fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinejoin="round" strokeLinecap="round"/>
          </svg>{text}</Link></li>)}</ul>
      </Row>
      <Row id="yayinevleri" art="matbaa" alt="Matbaa tezgâhında kitaplar, pirinç mühür ve kırmızı mühür mumu"
        kicker="Yayınevleri İçin Kevser" title="Her nüshaya" accent="bir mühür">
        <p>Yayınevleri Kevser’e aidat ödemeden başvurabilir. Başvurusu onaylanan yayınevleri, kendilerine ayrılan kontenjan içinde kitaplarını mühürlü olarak sunabilir.</p>
        <p>Okur, nüshasındaki kodu kitaplığına eklediğinde o esere katkı sunabilir. Kitabın baskı dilini seçerek yorumlara ve çevirilere ulaşabilir.</p>
        <div className={s.buttons}><Link href={base+"/publishers"}>Yayınevlerine git →</Link></div>
      </Row>
      <Row id="yayinci" art="studyo" alt="Sesli kitap stüdyosunda mikrofon, kulaklık ve açık bir eser"
        kicker="Yayıncılar İçin Kevser" title="Yayıncı" accent="stüdyosu">
        <p>Bir eseri yayına hazırla, okur katkılarını değerlendir veya sesli kitap çalışmalarına katıl.</p>
        <p>Profilinden yayıncılık başvurunu başlat. Sözleşmeyi inceleyip sesli onayını ilet. Başvurun kabul edildiğinde stüdyoya yine profilinden ulaşabilirsin.</p>
        <div className={s.buttons}><Link href={base+"/profile?sekme=yayinci"}>Yayıncı başvurusu ve stüdyo →</Link></div>
      </Row>
      <Row id="gelir" art="terazi" alt="Bir kütüphanede kitaplarla çevrili, dengede duran pirinç terazi"
        kicker="Gelir Paylaşımı ve Hakemlik" title="Emeğin" accent="karşılığı">
        <p>Bir katkı yeni baskıda yer aldığında, katkı sahibinin de o baskının satış gelirinden pay alması amaçlanır.</p>
        <details><summary>Gelir paylaşımı nasıl belirlenir?</summary><p>Paylar ilgili baskının sözleşmesinde belirlenir. Kevser için planlanan platform payı %10’dur. Katkı sahiplerinin payları için gelir paylaşım modeli hazırlanıyor.</p></details>
        <details><summary>Katkıları kim değerlendirir?</summary><p>Okurlar katkılara oy verir. Yayıncı, seçim sonuçlarını ve katkıları yeni baskıya hazırlık sırasında değerlendirir.</p></details>
        <details><summary>Şikâyet ve itiraz süreci nasıl işler?</summary><p>İki yayıncının değerlendirmesiyle içerik askıya alınabilir. Üye 24 saat içinde itiraz edebilir. Son kararı yönetici verir.</p></details>
        <details><summary>Gelirlerimi nereden takip edebilirim?</summary><p>Yayıncı stüdyosundaki Gelirler bölümü bu amaçla hazırlanıyor. Ödeme sistemi henüz etkin değil.</p></details>
      </Row>
    </div>
    <footer id="iletisim" className={s.footer}>
      <a href="#biz">Kevser</a><a href="#okuyucu">Okuyucular</a><a href="#yayinevleri">Yayınevleri</a>
      <a href="#yayinci">Yayıncılar</a><a href="#gelir">Gelir paylaşımı ve hakemlik</a><a href="#biz">Başa dön ↑</a>
    </footer>
  </main>;
}
