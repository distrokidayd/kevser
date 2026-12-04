"use client";

import Link from "next/link";
import SecimParsomeni from "./SecimParsomeni";
import SecimMetni from "./SecimMetni";
import layout from "./navbar.module.css";
import { SignInButton, SignUpButton, UserButton, useUser } from "@clerk/nextjs";
import { useLanguage } from "../context/LanguageContext";
import { translations } from "../lib/translations";
import { turBasliklari, turYollari } from "../lib/kitapTurleri";
import { useParams } from "next/navigation";

export default function Navbar() {
  const { isSignedIn } = useUser();
  const { siteLanguage } = useLanguage();
  const params = useParams();

  const lang = params?.lang || "tr";

  const t = translations[siteLanguage] || translations["Türkçe"];
  const turler = turBasliklari(lang, siteLanguage);

  return (
    <nav className={layout.navbar}>
        <Link href={`/${lang}`} style={styles.brand}>
          Kevser
        </Link>

        <div className={layout.documents}>
          <SecimParsomeni label="Kevser Yayın Evi İrade Beyanı" title="İrade Beyanı" linkStyle={styles.documentLink} />
          <SecimParsomeni label="Kevser Yayın Evi Ahdi" title="Ahdi" linkStyle={styles.documentLink} />
          <SecimParsomeni label="Kevser Yayın Evi Sandığı" title="Sandığı" linkStyle={styles.documentLink} />
          <SecimParsomeni label="Seçim Usulümüz" linkStyle={styles.documentLink}><SecimMetni /></SecimParsomeni>
        </div>
      <div className={layout.sections}>
        {turYollari.map((yol, i) => <Link key={yol} href={`/${lang}/books/tur/${yol}`} style={styles.link}>{turler[i]}</Link>)}
        <Link href={`/${lang}/books`} style={styles.link}>{t.books}</Link>
        <Link href={`/${lang}/store`} style={styles.link}>{t.store}</Link>
        <Link href={`/${lang}/publishers`} style={styles.link}>{t.publishers}</Link>
        <Link href={`/${lang}/audiobooks`} style={styles.link}>{t.audiobooks}</Link>
        <Link href={`/${lang}/articles`} style={styles.link}>{t.articles}</Link>
      </div>

      <div className={layout.account}>
        {isSignedIn ? (
          <UserButton afterSignOutUrl="/" />
        ) : (
          <>
            <SignInButton mode="modal">
              <button style={styles.loginButton}>Giriş</button>
            </SignInButton>

            <SignUpButton mode="modal">
              <button style={styles.signupButton}>Üye Ol</button>
            </SignUpButton>
          </>
        )}
        <Link href={`/${lang}/profile`} style={styles.link}>{t.profile}</Link>
      </div>
    </nav>
  );
}

const styles = {
  brand: {
    color: "#f5b400",
    textDecoration: "none",
    fontSize: "24px",
    fontWeight: "900",
  },
  documentLink: {
    color: "#fff",
    textDecoration: "none",
    fontSize: "14px",
    borderLeft: "1px solid #333",
    paddingLeft: "14px",
  },
  link: {
    color: "#e5e5e5",
    textDecoration: "none",
    fontWeight: "700",
  },
  loginButton: {
    border: "1px solid #333",
    background: "transparent",
    color: "#fff",
    borderRadius: "10px",
    padding: "9px 12px",
    cursor: "pointer",
  },
  signupButton: {
    background: "#f5b400",
    color: "#000",
    border: "none",
    borderRadius: "10px",
    padding: "9px 12px",
    cursor: "pointer",
  },
};
