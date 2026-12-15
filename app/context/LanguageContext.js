"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import {useAuth} from "@clerk/nextjs";

const LanguageContext = createContext({
  siteLanguage: "Türkçe",
  loadingLanguage: true,
  reloadLanguage: async () => {},
});

export function LanguageProvider({ children }) {
  const {isLoaded,userId}=useAuth();
  const sequence=useRef(0);
  const [siteLanguage, setSiteLanguage] = useState("Türkçe");
  const [loadingLanguage, setLoadingLanguage] = useState(true);

  async function loadSiteLanguage() {
    const request=++sequence.current;
    try {
      setLoadingLanguage(true);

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
