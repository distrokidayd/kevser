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
          <SecimParsomeni label="İrade Beyanı" title="İrade Beyanı" linkStyle={styles.documentLink} />
          <SecimParsomeni label="Kevser Yayın Evi Ahdi" title="Ahdi" linkStyle={styles.documentLink} />
          <SecimParsomeni label="Kevser Yayın Evi Sandığı" title="Sandığı" linkStyle={styles.documentLink} />
          <SecimParsomeni label="Seçim Usulümüz" linkStyle={styles.documentLink}><SecimMetni /></SecimParsomeni>
        </div>
      <div className={layout.sections}>
        {turYollari.map((yol, i) => <Link key={yol} aria-current={params?.tur===yol?"page":undefined} href={`/${lang}/books/tur/${yol}`} style={styles.link}>{turler[i]}</Link>)}
        <Link href={`/${lang}/books`} style={styles.link}>{t.books}</Link>
        <Link href={`/${lang}/store`} style={styles.link}>{t.store}</Link>
        <Link href={`/${lang}/publishers`} style={styles.link}>{t.publishers}</Link>
        <Link href={`/${lang}/audiobooks`} style={styles.link}>{t.audiobooks}</Link>
      </div>

      <div className={layout.account}>
        <Link href={`/${lang}/profile`} style={styles.link}>{t.profile}</Link>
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
      </div>
    </nav>
  );
}

const styles = {
  brand: {
    color: "#f6bd55",
    textDecoration: "none",
    fontSize: "clamp(25px, 3vw, 44px)",
    fontWeight: "500",
  },
  documentLink: {
    color: "#fff",
    textDecoration: "none",
    fontSize: "clamp(14px, 1.24vw, 19px)",
  },
  link: {
    color: "#fff9ed",
    textDecoration: "none",
    fontWeight: "500",
  },
  loginButton: {
    border: "none",
    background: "transparent",
    color: "#fff",
    font: "inherit",
    padding: "9px 12px",
    cursor: "pointer",
  },
  signupButton: {
    background: "#f3c267",
    color: "#000",
    border: "none",
    font: "inherit",
    borderRadius: "4px",
    padding: "9px 12px",
    cursor: "pointer",
  },
};
