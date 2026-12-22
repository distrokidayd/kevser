"use client";
import {useAuth} from "@clerk/nextjs";

import ReportReview from "../components/ReportReview";
import { useState } from "react";

export default function PublisherPanel() {
  const {isLoaded,userId}=useAuth();
  if(!isLoaded)return <p role="status">Oturum doğrulanıyor…</p>;
  if(!userId)return <p>Panele erişmek için giriş yapın.</p>;
  return <MemberPanel key={userId}/>;
}
function MemberPanel() {
  const [activeTab, setActiveTab] = useState("dashboard");

  return (
    <main style={styles.page}>
      <section style={styles.header}>
        <div>
          <p style={styles.smallTitle}>Kevser Yayın Evi</p>
          <h1 style={styles.title}>Yayıncı Paneli</h1>
          <p style={styles.subtitle}>
            Yayıncı yönetimi, şikayet havuzu, gelir takibi ve profil ayarları
          </p>
        </div>
      </section>

      <section style={styles.tabs}>
        <button
          style={activeTab === "dashboard" ? styles.activeTab : styles.tab}
          onClick={() => setActiveTab("dashboard")}
        >
          Stüdyo
        </button>

        <button
          style={activeTab === "havuz" ? styles.activeTab : styles.tab}
          onClick={() => {
            setActiveTab("havuz");
          }}
        >
          Şikâyet havuzu
        </button>

        <button
          style={activeTab === "gelirler" ? styles.activeTab : styles.tab}
          onClick={() => setActiveTab("gelirler")}
        >
          Gelirler
        </button>

        <button
          style={activeTab === "profil" ? styles.activeTab : styles.tab}
          onClick={() => setActiveTab("profil")}
        >
          Yayıncı Profil Ayarları
        </button>
      </section>

      {activeTab === "dashboard" && (
        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Stüdyo Dashboard</h2>

          <div style={styles.grid}>
            <div style={styles.infoBox}>
              <h3>Traditional Eser Havuzu</h3>
              <p>Telifsiz eserler bu havuzda yönetilecek.</p>
            </div>

            <div style={styles.infoBox}>
              <h3>Telifli Eser Havuzu</h3>
              <p>Telifli eser başvuruları ve süreçleri burada takip edilecek.</p>
            </div>

            <div style={styles.infoBox}>
              <h3>Dil Seçimi</h3>
              <p>Yayıncılar çalışma dili ve çeviri alanlarını buradan seçecek.</p>
            </div>

            <div style={styles.infoBox}>
              <h3>Süre Sistemi</h3>
              <p>15 gün çalışma süresi + 5 gün uzatma mantığı burada işleyecek.</p>
            </div>
          </div>
        </section>
      )}

      {activeTab === "havuz" && <ReportReview expanded publisherView/>}

      {activeTab === "gelirler" && (
        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Gelirler</h2>

          <div style={styles.infoBox}>
            <h3>Gelir Sistemi</h3>
            <p>
              Yorumlu baskılardan elde edilen gelirin 5&apos;te 1&apos;i katkı
              havuzuna aktarılacak. Yayıncılara puan sistemine göre dağıtılacak.
            </p>
          </div>
        </section>
      )}

      {activeTab === "profil" && (
        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Yayıncı Profil Ayarları</h2>

          <div style={styles.grid}>
            <div style={styles.infoBox}>
              <h3>Kullanıcı Bilgileri</h3>
              <p>Ad, mail, telefon ve adres bilgileri burada düzenlenecek.</p>
            </div>

            <div style={styles.infoBox}>
              <h3>Müstear İsim</h3>
              <p>Yayıncı isterse müstear isimle görünebilecek.</p>
            </div>

            <div style={styles.infoBox}>
              <h3>Dini Seçim ve Mezhep</h3>
              <p>Bu alan en fazla 2 kez değiştirilebilecek.</p>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f6f1e8",
    padding: "32px",
    color: "#2d2418",
    fontFamily: "Arial, sans-serif",
  },
  header: {
    background: "#3b2f20",
    color: "#fff",
    padding: "28px",
    borderRadius: "18px",
    marginBottom: "20px",
  },
  smallTitle: {
    margin: 0,
    color: "#d8b46a",
    fontSize: "14px",
  },
  title: {
    margin: "8px 0",
    fontSize: "34px",
  },
  subtitle: {
    margin: 0,
    color: "#eee2cf",
  },
  tabs: {
    display: "flex",
    flexWrap: "wrap",
    gap: "10px",
    marginBottom: "20px",
  },
  tab: {
    padding: "12px 16px",
    borderRadius: "12px",
    border: "1px solid #d8c7aa",
    background: "#fff",
    cursor: "pointer",
    color: "#3b2f20",
    fontWeight: "600",
  },
  activeTab: {
    padding: "12px 16px",
    borderRadius: "12px",
    border: "1px solid #3b2f20",
    background: "#3b2f20",
    cursor: "pointer",
    color: "#fff",
    fontWeight: "700",
  },
  card: {
    background: "#fffaf2",
    border: "1px solid #e2d2b8",
    borderRadius: "18px",
    padding: "24px",
    boxShadow: "0 10px 25px rgba(0,0,0,0.08)",
  },
  sectionHeader: {
    display: "flex",
    justifyContent: "space-between",
    gap: "16px",
    alignItems: "center",
    marginBottom: "18px",
  },
  sectionTitle: {
    margin: 0,
    fontSize: "26px",
    color: "#2d2418",
  },
  sectionDesc: {
    marginTop: "6px",
    color: "#6f604c",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "16px",
  },
  infoBox: {
    background: "#fff",
    border: "1px solid #e5d6bd",
    borderRadius: "14px",
    padding: "18px",
  },
  refreshButton: {
    padding: "10px 14px",
    borderRadius: "10px",
    border: "none",
    background: "#8b5e2b",
    color: "#fff",
    cursor: "pointer",
    fontWeight: "700",
  },
  emptyText: {
    background: "#fff",
    border: "1px dashed #c9b28c",
    borderRadius: "12px",
    padding: "18px",
    color: "#6f604c",
  },
  reportList: {
    display: "grid",
    gap: "14px",
  },
  reportCard: {
    background: "#fff",
    border: "1px solid #e0ccb0",
    borderRadius: "16px",
    padding: "18px",
  },
  reportTop: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "12px",
  },
  badge: {
    background: "#fff0d6",
    color: "#7a4d12",
    padding: "6px 10px",
    borderRadius: "999px",
    fontSize: "13px",
    fontWeight: "700",
  },
  status: {
    background: "#eee",
    color: "#333",
    padding: "6px 10px",
    borderRadius: "999px",
    fontSize: "13px",
  },
  voteSummary: {
    display: "flex",
    gap: "10px",
    marginTop: "14px",
    marginBottom: "10px",
    flexWrap: "wrap",
  },
  approveCount: {
    background: "#e8f5ec",
    color: "#236b3a",
    padding: "8px 12px",
    borderRadius: "999px",
    fontWeight: "700",
    fontSize: "14px",
  },
  rejectCount: {
    background: "#fdecec",
    color: "#8a2525",
    padding: "8px 12px",
    borderRadius: "999px",
    fontWeight: "700",
    fontSize: "14px",
  },
  progressWrap: {
    width: "100%",
    height: "8px",
    background: "#eee2cf",
    borderRadius: "999px",
    overflow: "hidden",
    marginBottom: "14px",
  },
  progressApprove: {
    height: "100%",
    background: "#2f7d46",
    borderRadius: "999px",
  },
  actions: {
    display: "flex",
    gap: "10px",
    marginTop: "14px",
    flexWrap: "wrap",
  },
  approveButton: {
    padding: "10px 14px",
    borderRadius: "10px",
    border: "none",
    background: "#2f7d46",
    color: "#fff",
    cursor: "pointer",
    fontWeight: "700",
  },
  rejectButton: {
    padding: "10px 14px",
    borderRadius: "10px",
    border: "none",
    background: "#9b2f2f",
    color: "#fff",
    cursor: "pointer",
    fontWeight: "700",
  },
};
