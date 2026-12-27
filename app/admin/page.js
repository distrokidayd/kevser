"use client";
import {useAuth} from "@clerk/nextjs";
import AgreementEditor from "../components/AgreementEditor";
import PublisherReview from "../components/PublisherReview";
import SealIssuer from "../components/SealIssuer";
import CatalogAdmin from "../components/CatalogAdmin";
import SelectionAdmin from "../components/SelectionAdmin";

import ReportReview from "../components/ReportReview";
import { useState } from "react";

export default function AdminPanel() {
  const {isLoaded,userId,sessionId}=useAuth();
  if(!isLoaded)return <p role="status">Oturum doğrulanıyor…</p>;
  if(!userId||!sessionId)return <p>Panele erişmek için giriş yapın.</p>;
  return <MemberPanel key={JSON.stringify([userId,sessionId])} sessionId={sessionId} userId={userId}/>;
}
function MemberPanel({userId,sessionId}) {
  const [activeTab, setActiveTab] = useState("dashboard");

  const [applications, setApplications] = useState([]);
  const [applicationsLoading, setApplicationsLoading] = useState(false);

  const [applicationError,setApplicationError]=useState("");
  const [catalogOpened,openCatalog]=useState(false);
  const [editorOpened,openEditor]=useState(false);

  const loadApplications = async () => {
    setApplicationsLoading(true);
    setApplicationError("");
    try {
      const res=await fetch("/api/admin/get-publisher-applications",{cache:"no-store",headers:{"x-kevser-session":sessionId,"x-kevser-member":userId}});
      const data=await res.json();
      if(!data.success)throw Error();
      setApplications(data.applications||[]);
    }catch{
      setApplications([]);
      setApplicationError("Başvurular alınamadı. Yönetici oturumunu kontrol edip yeniden deneyin.");
    }finally{setApplicationsLoading(false)}
  };

  async function resolveApplication(applicationId,action,adminNote){
    const res=await fetch("/api/admin/resolve-publisher-application",{
      method:"POST",headers:{"x-kevser-session":sessionId,"x-kevser-member":userId,"Content-Type":"application/json"},
      body:JSON.stringify({applicationId,action,adminNote,reviewed:true})
    });
    const data=await res.json();
    if(!data.success)throw Error(data.error||"Karar kaydedilemedi.");
    await loadApplications();
  }
  return (
    <main style={styles.page}>
      <section style={styles.header}>
        <p style={styles.smallTitle}>Kevser Yayın Evi</p>
        <h1 style={styles.title}>Admin Paneli</h1>
        <SelectionAdmin/>
        <p style={styles.subtitle}>
          Kullanıcı, yayıncı, şikayet, itiraz, kitap, mühür kodu ve platform ayarları yönetimi
        </p>
      </section>

      <section style={styles.tabs}>
        <button style={activeTab === "dashboard" ? styles.activeTab : styles.tab} onClick={() => setActiveTab("dashboard")}>
          Admin Dashboard
        </button>

        <button style={activeTab === "publisherApplications" ? styles.activeTab : styles.tab} onClick={() => { setActiveTab("publisherApplications"); loadApplications(); }}>
          Yayıncı Başvuruları
        </button>

        <button style={activeTab === "reports" ? styles.activeTab : styles.tab} onClick={() => { setActiveTab("reports"); }}>
          Şikayet Havuzu
        </button>

        <button style={activeTab === "appeals" ? styles.activeTab : styles.tab} onClick={() => { setActiveTab("appeals"); }}>
          İtirazlar
        </button>

        <button style={activeTab === "books" ? styles.activeTab : styles.tab} onClick={() => {openCatalog(true);setActiveTab("books")}}>
          Kitap Yönetimi
        </button>

        <button style={activeTab === "seal" ? styles.activeTab : styles.tab} onClick={() => setActiveTab("seal")}>
          Mühür Kodu
        </button>

        <button style={activeTab === "settings" ? styles.activeTab : styles.tab} onClick={() => { setActiveTab("settings"); openEditor(true); }}>
          Platform Ayarları
        </button>
      </section>

      {activeTab === "dashboard" && (
        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Admin Dashboard</h2>

          <div style={styles.grid}>
            <div style={styles.infoBox}>
              <h3>Kullanıcı Yönetimi</h3>
              <p>Kullanıcı profilleri ve roller burada yönetilecek.</p>
            </div>

            <div style={styles.infoBox}>
              <h3>Yayıncı Yönetimi</h3>
              <p>Yayıncı başvuruları ve yetkilendirmeler burada kontrol edilecek.</p>
            </div>

            <div style={styles.infoBox}>
              <h3>Moderasyon</h3>
              <p>Şikayetler, askıya alınan içerikler ve itirazlar burada izlenecek.</p>
            </div>

            <div style={styles.infoBox}>
              <h3>Platform Ayarları</h3>
              <p>Yayıncı anlaşma metni ve site ayarları buradan düzenlenecek.</p>
            </div>
          </div>
        </section>
      )}

      {activeTab === "publisherApplications" && (
        <section style={styles.card}>
          <div style={styles.sectionHeader}>
            <div>
              <h2 style={styles.sectionTitle}>Yayıncı Başvuruları</h2>
              <p style={styles.sectionDesc}>
                Yayıncı olmak isteyen kullanıcıların başvuruları burada incelenir.
              </p>
            </div>

            <button style={styles.refreshButton} onClick={loadApplications}>
              Yenile
            </button>
          </div>

          {applicationsLoading && <p style={styles.emptyText}>Başvurular yükleniyor...</p>}

          {applicationError&&<p role="alert">{applicationError}</p>}{!applicationError && !applicationsLoading && applications.length === 0 && (
            <p style={styles.emptyText}>Henüz yayıncı başvurusu yok.</p>
          )}

          <div style={styles.reportList}>
            {applications.map((application) => (
              <div key={application.id} style={styles.reportCard}>
                <div style={styles.reportTop}>
                  <span style={styles.badge}>Yayıncı Başvurusu</span>
                  <span style={styles.status}>{{approved:"Onaylandı",rejected:"Reddedildi",pending:"Bekliyor"}[application.status]||"Durum belirsiz"}</span>
                </div>

                <p><strong>Başvuru ID:</strong> {application.id}</p>
                <p><strong>Kullanıcı ID:</strong> {application.user_id}</p>
                <p><strong>Ad Soyad:</strong> {application.full_name}</p>
                <p><strong>E-posta:</strong> {application.email}</p>
                <p><strong>Telefon:</strong> {application.phone || "Yok"}</p>
                <p><strong>Tecrübe / Sosyal Bilgiler:</strong></p>
                <pre style={styles.preBox}>{application.experience || "Belirtilmemiş"}</pre>
                <p><strong>Başvuru Sebebi:</strong> {application.reason}</p>

                {application.status==="pending"&&<PublisherReview member={userId} sessionId={sessionId} id={application.id} name={application.full_name} onDecision={(action,note)=>resolveApplication(application.id,action,note)}/>}
              </div>
            ))}
          </div>
        </section>
      )}

      {activeTab === "reports" && <ReportReview key="reports" expanded/>}
      {activeTab === "appeals" && <ReportReview key="appeals" expanded appealsOnly/>}

      {catalogOpened && (
        <section hidden={activeTab!=="books"} style={styles.card}>
          <h2 style={styles.sectionTitle}>Kitap Yönetimi</h2>
          <CatalogAdmin/>
        </section>
      )}

      {activeTab === "seal" && <SealIssuer/>}
      {editorOpened&&<section hidden={activeTab!=="settings"} style={styles.card}>
        <h2 style={styles.sectionTitle}>Yayıncı sözleşmesi</h2>
        <AgreementEditor member={userId} sessionId={sessionId}/>
      </section>}
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4efe5",
    padding: "32px",
    color: "#2d2418",
    fontFamily: "Arial, sans-serif"
  },
  header: {
    background: "#24180f",
    color: "#fff",
    padding: "28px",
    borderRadius: "18px",
    marginBottom: "20px"
  },
  smallTitle: {
    margin: 0,
    color: "#d8b46a",
    fontSize: "14px"
  },
  title: {
    margin: "8px 0",
    fontSize: "34px"
  },
  subtitle: {
    margin: 0,
    color: "#eee2cf"
  },
  tabs: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    marginBottom: "20px"
  },
  tab: {
    padding: "12px 16px",
    borderRadius: "12px",
    border: "1px solid #d8c7aa",
    background: "#fff",
    cursor: "pointer",
    color: "#3b2f20",
    fontWeight: "600"
  },
  activeTab: {
    padding: "12px 16px",
    borderRadius: "12px",
    border: "1px solid #24180f",
    background: "#24180f",
    cursor: "pointer",
    color: "#fff",
    fontWeight: "700"
  },
  card: {
    background: "#fffaf2",
    border: "1px solid #e2d2b8",
    borderRadius: "18px",
    padding: "24px",
    boxShadow: "0 10px 25px rgba(0,0,0,0.08)"
  },
  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: "16px",
    alignItems: "center",
    marginBottom: "18px"
  },
  sectionTitle: {
    margin: "0 0 18px 0",
    fontSize: "26px",
    color: "#2d2418"
  },
  sectionDesc: {
    marginTop: 0,
    color: "#6f604c"
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "16px"
  },
  infoBox: {
    background: "#fff",
    border: "1px solid #e5d6bd",
    borderRadius: "14px",
    padding: "18px"
  },
  emptyText: {
    background: "#fff",
    border: "1px dashed #c9b28c",
    borderRadius: "12px",
    padding: "18px",
    color: "#6f604c"
  },
  refreshButton: {
    padding: "10px 14px",
    borderRadius: "10px",
    border: "none",
    background: "#8b5e2b",
    color: "#fff",
    cursor: "pointer",
    fontWeight: "700"
  },
  reportList: {
    display: "grid",
    gap: "14px"
  },
  reportCard: {
    background: "#fff",
    border: "1px solid #e0ccb0",
    borderRadius: "16px",
    padding: "18px"
  },
  reportTop: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "12px"
  },
  badge: {
    background: "#fff0d6",
    color: "#7a4d12",
    padding: "6px 10px",
    borderRadius: "999px",
    fontSize: "13px",
    fontWeight: "700"
  },
  status: {
    background: "#eee",
    color: "#333",
    padding: "6px 10px",
    borderRadius: "999px",
    fontSize: "13px"
  },
  voteSummary: {
    display: "flex",
    gap: "10px",
    marginTop: "14px",
    marginBottom: "10px",
    flexWrap: "wrap"
  },
  approveCount: {
    background: "#e8f5ec",
    color: "#236b3a",
    padding: "8px 12px",
    borderRadius: "999px",
    fontWeight: "700",
    fontSize: "14px"
  },
  rejectCount: {
    background: "#fdecec",
    color: "#8a2525",
    padding: "8px 12px",
    borderRadius: "999px",
    fontWeight: "700",
    fontSize: "14px"
  },
  adminActions: {
    display: "flex",
    gap: "10px",
    marginTop: "16px",
    flexWrap: "wrap"
  },
  keepSuspendedButton: {
    padding: "10px 14px",
    borderRadius: "10px",
    border: "none",
    background: "#7a4d12",
    color: "#fff",
    cursor: "pointer",
    fontWeight: "700"
  },
  restoreButton: {
    padding: "10px 14px",
    borderRadius: "10px",
    border: "none",
    background: "#2f7d46",
    color: "#fff",
    cursor: "pointer",
    fontWeight: "700"
  },
  formBox: {
    maxWidth: "460px",
    background: "#fff",
    border: "1px solid #e5d6bd",
    borderRadius: "14px",
    padding: "20px"
  },
  formBoxWide: {
    maxWidth: "900px",
    background: "#fff",
    border: "1px solid #e5d6bd",
    borderRadius: "14px",
    padding: "20px"
  },
  label: {
    display: "block",
    fontWeight: "700",
    marginBottom: "8px"
  },
  input: {
    width: "100%",
    padding: "12px",
    borderRadius: "10px",
    border: "1px solid #d8c7aa",
    marginBottom: "12px",
    fontSize: "15px",
    boxSizing: "border-box"
  },
  textarea: {
    width: "100%",
    minHeight: "260px",
    padding: "12px",
    borderRadius: "10px",
    border: "1px solid #d8c7aa",
    marginBottom: "12px",
    fontSize: "15px",
    boxSizing: "border-box",
    fontFamily: "Arial, sans-serif",
    lineHeight: "1.6"
  },
  primaryButton: {
    padding: "12px 16px",
    borderRadius: "10px",
    border: "none",
    background: "#24180f",
    color: "#fff",
    cursor: "pointer",
    fontWeight: "700",
    fontSize: "15px"
  },
  message: {
    marginTop: "12px",
    color: "#6f604c"
  },
  sealResult: {
    marginTop: "16px",
    padding: "16px",
    borderRadius: "12px",
    background: "#f6f1e8",
    border: "1px dashed #bfa36f"
  },
  sealLabel: {
    margin: "0 0 8px 0",
    color: "#6f604c",
    fontSize: "14px"
  },
  sealCode: {
    fontSize: "24px",
    letterSpacing: "2px",
    color: "#24180f"
  },
  preBox: {
    whiteSpace: "pre-wrap",
    background: "#f6f1e8",
    border: "1px solid #ead8bd",
    borderRadius: "12px",
    padding: "12px",
    color: "#3b2f20"
  }
};
