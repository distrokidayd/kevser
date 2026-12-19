import {notFound} from "next/navigation";
import {guide} from "../../lib/previewGuide.mjs";
export const dynamic="force-dynamic";
export const metadata={title:"Önizleme rehberi · Kevser",robots:{index:false,follow:false}};
const tours=[
 ["Okur Alanı","Kitapları sıralayın, bir yazar arayın ve bir kitabın katkı sayfasını açın.","books"],
 ["Popüler kitap örneği","Kıyıda Bir Ev’in örnek sayfalarını okuyun. Kaldığınız yer bu sekmede saklanır.","books/ekin-tuna/kiyida-bir-ev/tr#ornek-metin"],
 ["Yayıncı başvurusu","Başvuru formunu örnek bilgilerle inceleyin. Bu deneme gerçek bir başvuru göndermez.","basvuru-denemesi"],
 ["Oy denemesi","Devlet’e ait örnek mühürle 70 puan verin. Katkı 280 puan kazanırken günlük olumlu bakiyenizde 30 puan kalır.","oy-denemesi"],
 ["Yayıncı stüdyosu","Örnek EPUB açın, bir paragrafı düzenleyin ve kopyasını indirin. Misafir planı yalnızca bu sekmede kalır.","studyo-onizleme"],
 ["Mühür ve kitaplık","Mühür denemesinde aynı eserin farklı baskılarını seçip kitap sayfalarını karşılaştırın.","profile?sekme=kitaplik#muhur-ekle"],
 ["Şikâyet incelemesi","Örnek bir başvuru üzerinden yayıncı değerlendirmesini inceleyin.","inceleme-denemesi"]
];
export default async function Preview({params}){
 const state=guide(process.env);
 if(!state||(await params).lang!=="tr")notFound();
 return <main style={{background:"#f8f5ed",color:"#143c43",padding:"clamp(20px,5vw,72px)",minHeight:"85vh"}}>
  <div style={{maxWidth:980,margin:"auto"}}>
   <small style={{letterSpacing:3}}>KEVSER · TASARIM ÖNİZLEMESİ</small>
   <h1 style={{font:"clamp(32px,5vw,58px) Georgia"}}>Önizleme rehberi</h1>
   <p>Örneklerle deneyin. Herhangi bir ödeme alınmaz.</p>
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,340px),1fr))",gap:16,marginBlock:24}}>
    {tours.filter(([, ,path])=>!state.isolated||!path.startsWith("profile")).map(([name,body,path])=>
      <a key={path} href={"/tr/"+path} style={{background:"#fffdf8",padding:24,border:"1px solid #d8ccae",borderRadius:16,color:"#174a47",textDecoration:"none",lineHeight:1.6}}>
       <strong style={{font:"bold 21px Georgia"}}>{name} ↗</strong><p>{body}</p>
      </a>)}
   </div>
   <section style={{background:"#082937",color:"#fff7e3",padding:"clamp(16px,4vw,36px)",borderRadius:18}}>
    <h2>Üye işlemleri</h2>
    <p>{state.isolated?"Ayrı deneme ortamı tanımlı. İşlemleri deneme hesabıyla kontrol edin.":"Ayrı test veritabanı tanımlı değil. Ortak önizlemede üye kayıtları değiştirilemez."}</p>
    {state.features.map(([label,on])=><div key={label} style={{borderTop:"1px solid #43616a",paddingBlock:12,display:"flex",flexWrap:"wrap",justifyContent:"space-between",gap:8}}><span>{label}</span><strong style={{color:on?"#88e9c8":"#f5c878"}}>{on?"Yapılandırıldı":"Kapalı"}</strong></div>)}
    <p>Bu liste önizlemedeki ayarları gösterir. Kayıt işlemleri ayrıca sınanmalıdır. Bazı işlemler yetkili hesap, mühür veya yayımlanmış sözleşme gerektirir.</p>
    <a style={{color:"#ffdc92"}} href="/tr/suhuf">Suhuf sayfam →</a>
   </section>
  </div>
 </main>
}
