import {auth} from "@clerk/nextjs/server";
import {notFound,redirect} from "next/navigation";
import {previewSealsOnly} from "../../../lib/sealPreview.mjs";
export const dynamic="force-dynamic";

const sections=[
 ["versions","Sürümler","Yeni gönderileri ve düzenlemeleri karşılaştır. Sürüm notu ekle ve önceki yayınları incele.","Sürümleri aç"],
 ["posts","Gönderiler ve renkler","Tarih veya kelimeyle bul. Metni düzelt, tamamını ya da bir bölümünü işaretle. Ayet, hadis, atıf ve yazar notlarını düzenle.","Gönderileri düzenle"],
 ["dictionary","Atıf sözlüğü","İfadeleri ara, ayet gruplarını ve mealleri düzenle.","Sözlüğü aç"],
 ["hadis","Hadis","Gece bulutlusu ile işaretlediğin metinlere kaynak ve özgün metin ekle.","Hadisleri aç"],
 ["gardens","Salih ameller","Davetleri ve ilgili gönderileri birlikte incele.","Davetleri aç"],
 ["history","Geçmiş","Gönderi düzenlemelerini incele veya geri al.","Geçmişi aç"],
 ["book","Kitap adları ve ön sözler","İlk ad EPUB başlığıdır. Diğer adlar okuma görünümünde kullanılır. Ön sözleri ayrı ayrı yaz ve okuma sırasını değiştir.","Ön sözleri aç"],
 ["archive","X arşivi ve baskı","Yeni ZIP dosyanı seç. Aynı numaralı gönderiler tekrar eklenmez. Yazılarını, notlarını ve renklerini koruyarak kitabı genişlet.","Arşiv ve yedekler"],
 ["reader","EPUB okuma masası","Bir EPUB aç veya Arşiv ve baskı bölümünde tarih aralığı seçerek yeni bir cilt hazırla.","EPUB oku"]
];
export default async function BookDesk(){
 const session=await auth();
 if(!session.userId)redirect("/tr/admin");
 if(!session.sessionId||process.env.VERCEL_ENV!=="preview"||previewSealsOnly(process.env)||
   process.env.KEVSER_TEST_SUPABASE_REF!=="bkrywohaiusdzdiljadp"||session.userId!==process.env.ADMIN_USER_ID||
   session.userId!==(process.env.KEVSER_BOOK_EDITOR_OWNER_ID||process.env.ADMIN_USER_ID))notFound();
 return <main style={{background:"#f6f2e9",color:"#112e39",minHeight:"100vh",padding:"clamp(18px,5vw,70px) 5%",font:"16px/1.6 system-ui"}}>
 <div style={{maxWidth:1080,margin:"auto"}}>
 <a style={{color:"#195750"}} href="/tr/admin">← Yönetim konsolu</a>
 <header style={{margin:"20px 0",padding:"clamp(22px,5vw,54px)",background:"radial-gradient(circle at 96% 0%,#165952,#0a2534 65%)",borderRadius:22,color:"#fff9eb",borderBottom:"4px solid #cb9c50"}}>
 <small style={{letterSpacing:3,color:"#ebc686"}}>KEVSER　 /　 YAZAR MASASI</small>
 <h1 style={{margin:"18px 0",font:"clamp(30px,5vw,58px) Georgia"}}>İbrahim Milleti Suhufları</h1>
 <p>Yaşayan Kitap · Hayat Kitabı</p>
 <span>Bu sayfayı arşivin bulunduğu VDS’de aç. Düzenleyici ayrı sekmede çalışır. Dosyaların bu bilgisayarda kalır.</span>
 </header>
 <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,360px),1fr))",gap:18}}>
 {sections.map(([tab,name,description,action],i)=><section key={tab} style={{background:"#fffdf7",border:"1px solid #ddcfb4",padding:25,borderRadius:16,display:"flex",flexDirection:"column",alignItems:"start"}}>
 <small style={{color:"#906121",letterSpacing:3}}>0{i+1}　━━━━</small>
 <h2 style={{font:"28px Georgia",margin:"16px 0 0"}}>{name}</h2>
 <p style={{flex:1}}>{description}</p>
 <a style={{color:"white",background:"#105750",padding:"10px 18px",borderRadius:8,textDecoration:"none"}} href={"http://127.0.0.1:48763/#"+tab} target="_blank" rel="noopener noreferrer">{action} ↗</a>
 </section>)}</div>
 <p>Bağlantı açılmazsa VDS’de Belgeler → ChatGPT → kitap → Kitabim klasöründeki <b>Kitabimi Ac.cmd</b> dosyasını çalıştır.</p>
 <p>Arşiv eklemeden önce editör yedeğini indir. ZIP dosyalarını ve medya klasörlerini ayrıca sakla.</p>
 </div></main>;
}
