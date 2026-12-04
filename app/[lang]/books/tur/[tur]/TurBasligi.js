"use client";
import { useLanguage } from "../../../../context/LanguageContext";
import { turBasliklari } from "../../../../lib/kitapTurleri";

export default function TurBasligi({ lang, index }) {
  const { siteLanguage } = useLanguage();
  return <h1>{turBasliklari(lang, siteLanguage)[index]}</h1>;
}
