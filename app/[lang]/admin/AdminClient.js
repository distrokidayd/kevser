"use client";
import PublisherReview from "../../components/PublisherReview";
import AgreementEditor from "../../components/AgreementEditor";
import CatalogAdmin from "../../components/CatalogAdmin";
import SelectionAdmin from "../../components/SelectionAdmin";
import ReportReview from "../../components/ReportReview";
import SealIssuer from "../../components/SealIssuer";

import { useEffect, useState } from "react";
import {useLanguage} from "../../context/LanguageContext";

import {useAuth} from "@clerk/nextjs";
import ReaderSetup from "../../components/ReaderSetup";
export default function AdminPage({adminId,verifiedSession,bookAccess=false,setup}) {
  const {trial}=useLanguage();
  const {userId,isLoaded,sessionId}=useAuth();
  if(!isLoaded)return <p role="status">Oturum doğrulanıyor…</p>;
  if(!userId||!sessionId||userId!==adminId||sessionId!==verifiedSession)
    return <p style={{background:"#fff9ef",color:"#10333e",padding:24}}>Oturum değişti. <a href="/tr/admin">Yönetim erişimini yeniden doğrula</a></p>;
  if(trial)return <AdminWorkspace key="trial" trial/>;
  return <AdminWorkspace setup={setup} bookAccess={bookAccess} key={JSON.stringify([userId,sessionId])} userId={userId} sessionId={sessionId}/>;
}
function AdminWorkspace({bookAccess,userId,sessionId,trial=false,setup}) {
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    if(trial||!userId||!sessionId)return;
    const controller=new AbortController();
    fetch("/api/admin/catalog",{method:"HEAD",cache:"no-store",signal:controller.signal,
      headers:{"x-kevser-session":sessionId,"x-kevser-member":userId}})
      .then(res=>{
        if(!controller.signal.aborted)enableCatalog(res.status===204?true:res.status===403?false:"error");
      }).catch(()=>{if(!controller.signal.aborted)enableCatalog("error")});
    return ()=>controller.abort();
  },[userId,sessionId,trial,attempt]);
  const [catalog,enableCatalog]=useState(false);
  const [opened,openCatalog]=useState(false);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,setError]=useState("");
  const [notice,tell]=useState("");
  useEffect(() => {
    if(!trial)loadApplications();
  }, [trial]);

  async function loadApplications() {
    try {
      setLoading(true);
      setError("");
      const res=await fetch("/api/admin/publisher-applications",{cache:"no-store",headers:{"x-kevser-session":sessionId,"x-kevser-member":userId}});
      const data=await res.json();
      if(!res.ok||!data.success)throw Error();
      setApplications(data.applications||[]);
    }catch{
      setApplications([]);
      setError("Başvurular yüklenemedi. Oturumunuzu kontrol edip yeniden deneyin.");
    }finally{setLoading(false)}
  }
  async function reviewApplication(applicationId,decision,adminNote){
    tell("");
    const response=await fetch("/api/admin/review-publisher",{
      method:"POST",headers:{"x-kevser-session":sessionId,"x-kevser-member":userId,"Content-Type":"application/json"},
      body:JSON.stringify({applicationId,decision,adminNote,reviewed:true})
    });
    const data=await response.json();
    if(!response.ok||!data.success)throw Error(data.error||"Karar kaydedilemedi.");
    tell("Karar kaydedildi. Üyeye bildirim gönderildi.");
    await loadApplications();
  }
  if(trial)return <main style={styles.page}>
    <section style={styles.header}><div>
      <h1 style={styles.title}>Yönetici önizlemesi</h1>
      <p>Başvuru ve itiraz kararları örnek kayıtlarla denenir. Gerçek üyelerin durumu değişmez.</p>
      <p><a href="/tr/basvuru-denemesi">Başvuru ve yönetici kararını dene →</a></p>
      <p><a href="/tr/inceleme-denemesi">Şikâyet ve itiraz sürecini dene →</a></p>
      <p><a href="/tr/oy-denemesi#secim-kosullari">90 örnek katkıyla puan eşiklerini ve ilk 20 seçimini dene →</a></p>
    </div></section>
  </main>;
  return (
    <main style={styles.page}>
      {bookAccess&&<a href="/tr/admin/yasayan-kitap" style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:16,padding:"24px 28px",background:"linear-gradient(115deg,#102b38,#164e50)",border:"1px solid #be9852",borderRadius:16,color:"#fff9e9",textDecoration:"none"}}>
        <div><small style={{letterSpacing:2,color:"#f2c478"}}>İBRAHİM MİLLETİ SUHUFLARI</small>
          <h2 style={{font:"32px Georgia",margin:"8px 0"}}>Hayat Kitabı · Yaşayan Kitap</h2>
          <span>Gönderiler · Atıf sözlüğü · Hadis · Salih ameller · Arşiv · Sürümler · EPUB</span>
        </div><strong style={{color:"#ffda94"}}>Kitabımı düzenle →</strong>
      </a>}
      <ReaderSetup setup={setup}/>
      <section style={styles.header}>
        <div>
          <div style={styles.kicker}>Kevser Admin</div>
          <h1 style={styles.title}>Yayıncı Başvuruları</h1>
          <details style={{marginBlock:18}}>
            <summary style={{cursor:"pointer"}}>Yayıncı sözleşmesini düzenle</summary>
            <AgreementEditor member={userId} sessionId={sessionId}/>
          </details>
          <SelectionAdmin/>
          <ReportReview/>
          <SealIssuer/>
          <p style={styles.muted}>
            Yayıncı / Stüdyo başvuruları burada incelenir. Onaylanan kullanıcı geleneksel kitap havuzuna erişebilir.
          </p>
        </div>

        <button onClick={loadApplications} style={styles.refreshButton}>
          Yenile
        </button>
      </section>

      {catalog==="error"&&<button type="button" style={styles.refreshButton} onClick={()=>{enableCatalog(false);retry(n=>n+1)}}>Kitap yönetimi erişimini yeniden kontrol et</button>}
      {catalog===true&&<details style={{marginBlock:18}} onToggle={event=>{if(event.currentTarget.open)openCatalog(true)}}>
        <summary style={{cursor:"pointer",padding:14,color:"#153931",background:"#fff5dd",borderRadius:10}}>Kitap yönetimi · Kapak ve fiyat taslakları</summary>
        {opened&&<CatalogAdmin/>}
      </details>}
      <section style={styles.content}>
        {loading && <p style={styles.muted}>Başvurular yükleniyor...</p>}

        {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
        {!loading && !error && applications.length === 0 && (
          <div style={styles.emptyBox}>Henüz yayıncı başvurusu yok.</div>
        )}

        <div style={styles.list}>
          {applications.map((app) => (
            <article key={app.id} style={styles.card}>
              <div style={styles.cardTop}>
                <span style={styles.badge}>Yayıncı Başvurusu</span>
                <span style={statusStyle(app.status)}>
                  {{pending:"Bekliyor",approved:"Onaylandı",rejected:"Reddedildi"}[app.status]||"Durum belirsiz"}
                </span>
              </div>

              <div style={styles.grid}>
                <Info label="Ad Soyad" value={app.full_name} />
                <Info label="E-posta" value={app.email} />
                <Info label="Telefon" value={app.phone || "Yok"} />
                <Info label="Website" value={app.website || "Yok"} />
                <Info label="Kullanıcı ID" value={app.user_id} />
                <Info label="Tarih" value={new Date(app.created_at).toLocaleString("tr-TR")} />
              </div>

              <div style={styles.block}>
                <strong>Sosyal Linkler</strong>
                <p>{app.social_links || "Belirtilmemiş"}</p>
              </div>

              <div style={styles.block}>
                <strong>Deneyim</strong>
                <p>{app.experience || "Belirtilmemiş"}</p>
              </div>

              <div style={styles.block}>
                <strong>Başvuru Sebebi</strong>
                <p>{app.reason || "Belirtilmemiş"}</p>
              </div>

              {app.status==="pending"&&<PublisherReview member={userId} sessionId={sessionId} name={app.full_name} id={app.id}
                onDecision={(decision,note)=>reviewApplication(app.id,decision,note)}/>}
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

function Info({ label, value }) {
  return (
    <div style={styles.info}>
      <span>{label}</span>
      <strong>{value || "—"}</strong>
    </div>
  );
}

function statusStyle(status) {
  if (status === "approved") return styles.statusApproved;
  if (status === "rejected") return styles.statusRejected;
  return styles.statusPending;
}

const styles = {
  page: {
    minHeight: "100vh",
    padding: "44px 32px 80px",
    background:
      "radial-gradient(circle at 18% 12%, rgba(255,255,255,.9), transparent 18%), linear-gradient(180deg, #f8fdff 0%, #eef9ff 36%, #eefaf7 68%, #d7f1f5 100%)",
    color: "#163242"
  },
  header: {
    maxWidth: "1300px",
    margin: "0 auto 26px",
    display: "flex",
    justifyContent: "space-between",
    gap: "24px",
    alignItems: "center",
    background: "rgba(255,255,255,.76)",
    border: "1px solid rgba(15,59,77,.14)",
    borderRadius: "34px",
    padding: "30px",
    boxShadow: "0 24px 80px rgba(19,68,89,.12)"
  },
  kicker: {
    color: "#0fb7a6",
    letterSpacing: "4px",
    textTransform: "uppercase",
    fontSize: "12px",
    fontWeight: 900
  },
  title: {
    fontFamily: "Georgia, serif",
    color: "#0f3b4d",
    fontSize: "44px",
    margin: "10px 0"
  },
  muted: {
    color: "#5d7685",
    lineHeight: 1.7
  },
  refreshButton: {
    border: "none",
    background: "#0fb7a6",
    color: "white",
    borderRadius: "999px",
    padding: "12px 18px",
    fontWeight: 900,
    cursor: "pointer"
  },
  content: {
    maxWidth: "1300px",
    margin: "0 auto",
    background: "rgba(255,255,255,.76)",
    border: "1px solid rgba(15,59,77,.14)",
    borderRadius: "34px",
    padding: "26px",
    boxShadow: "0 24px 80px rgba(19,68,89,.12)"
  },
  emptyBox: {
    background: "white",
    border: "1px dashed rgba(15,59,77,.22)",
    borderRadius: "20px",
    padding: "24px",
    color: "#5d7685"
  },
  list: {
    display: "grid",
    gap: "18px"
  },
  card: {
    background: "white",
    border: "1px solid rgba(15,59,77,.14)",
    borderRadius: "26px",
    padding: "22px"
  },
  cardTop: {
    display: "flex",
    justifyContent: "space-between",
    gap: "14px",
    alignItems: "center",
    marginBottom: "18px"
  },
  badge: {
    background: "rgba(15,183,166,.12)",
    color: "#0f766e",
    borderRadius: "999px",
    padding: "8px 12px",
    fontWeight: 900,
    fontSize: "13px"
  },
  statusPending: {
    background: "#fff7ed",
    color: "#9a3412",
    borderRadius: "999px",
    padding: "8px 12px",
    fontWeight: 900,
    fontSize: "13px"
  },
  statusApproved: {
    background: "#dcfce7",
    color: "#166534",
    borderRadius: "999px",
    padding: "8px 12px",
    fontWeight: 900,
    fontSize: "13px"
  },
  statusRejected: {
    background: "#fee2e2",
    color: "#991b1b",
    borderRadius: "999px",
    padding: "8px 12px",
    fontWeight: 900,
    fontSize: "13px"
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(2,minmax(0,1fr))",
    gap: "12px",
    marginBottom: "16px"
  },
  info: {
    border: "1px solid rgba(15,59,77,.1)",
    borderRadius: "16px",
    padding: "12px",
    background: "#f8fdff"
  },
  block: {
    borderTop: "1px solid rgba(15,59,77,.1)",
    paddingTop: "14px",
    marginTop: "14px",
    color: "#163242",
    lineHeight: 1.7
  },
  textarea: {
    width: "100%",
    minHeight: "90px",
    marginTop: "16px",
    padding: "14px",
    borderRadius: "16px",
    border: "1px solid rgba(15,59,77,.18)",
    boxSizing: "border-box",
    fontSize: "15px"
  },
  actions: {
    display: "flex",
    gap: "10px",
    marginTop: "16px",
    flexWrap: "wrap"
  },
  approveButton: {
    border: "none",
    background: "#0fb7a6",
    color: "white",
    borderRadius: "999px",
    padding: "12px 16px",
    fontWeight: 900,
    cursor: "pointer"
  },
  rejectButton: {
    border: "none",
    background: "#b91c1c",
    color: "white",
    borderRadius: "999px",
    padding: "12px 16px",
    fontWeight: 900,
    cursor: "pointer"
  }
};
