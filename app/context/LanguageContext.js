"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import {useAuth} from "@clerk/nextjs";
import {trialLanguages} from "../lib/languagePreferences.mjs";
import {translations} from "../lib/translations";
import {languageNames} from "../lib/classicLabels";

const LanguageContext = createContext({
  siteLanguage: "Türkçe",
  loadingLanguage: true,
  reloadLanguage: async () => {},
});

export function LanguageProvider({ children,trial=false }) {
  const {isLoaded,userId}=useAuth();
  const sequence=useRef(0);
  const [siteLanguage, setSiteLanguage] = useState("Türkçe");
  const [loadingLanguage, setLoadingLanguage] = useState(true);

  async function loadSiteLanguage() {
    const request=++sequence.current;
    try {
      setLoadingLanguage(true);
      if(trial&&userId){
        const menus=Object.keys(translations);
        const local=trialLanguages(sessionStorage,userId,[...menus,...Object.values(languageNames)],menus);
        if(local){setSiteLanguage(local.site_language);return}
      }

      const res = await fetch("/api/get-site-language",{cache:"no-store"});
      const data = await res.json();

      if (request===sequence.current && data.success) {
        setSiteLanguage(data.siteLanguage || "Türkçe");
      }
    } catch (error) {
      console.error("Site dili alınamadı:", error);
      if(request===sequence.current)setSiteLanguage("Türkçe");
    } finally {
      if(request===sequence.current)setLoadingLanguage(false);
    }
  }

  useEffect(() => {
    setSiteLanguage("Türkçe");
    if(isLoaded)loadSiteLanguage();
    return ()=>{sequence.current++};
  }, [isLoaded,userId]);

  return (
    <LanguageContext.Provider
      value={{
        trial,
        siteLanguage,
        loadingLanguage,
        reloadLanguage: loadSiteLanguage,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
