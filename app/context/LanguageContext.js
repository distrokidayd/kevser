"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import {useAuth} from "@clerk/nextjs";
import {trialLanguages,languageReader} from "../lib/languagePreferences.mjs";
import {translations} from "../lib/translations";
import {languageNames} from "../lib/classicLabels";

const LanguageContext = createContext({
  siteLanguage: "Türkçe",
  readingLanguage: "Türkçe",
  loadingLanguage: true,
  reloadLanguage: async () => {},
});

export function LanguageProvider({ children,trial=false,allowCreation=false }) {
  const {isLoaded,userId,sessionId}=useAuth();
  const owner=JSON.stringify([isLoaded,userId,sessionId,trial]);
  const reader=useRef(null);
  const [result,setResult]=useState(null);
  const current=result?.owner===owner?result:null;

  useEffect(()=>{
    if(!isLoaded)return;
    const instance=languageReader(async signal=>{
      if(!userId||!sessionId)return null;
      if(trial){
        const menus=Object.keys(translations);
        const local=trialLanguages(sessionStorage,userId,[...menus,...Object.values(languageNames)],menus);
        return {nativeLanguage:local?.native_language,siteLanguage:local?.site_language};
      }
      const res=await fetch("/api/get-site-language",{cache:"no-store",signal,
        headers:{"x-kevser-member":userId,"x-kevser-session":sessionId}});
      if(!res.ok)return null;
      const data=await res.json();
      return data.success?data:null;
    },values=>setResult({owner,...values}));
    reader.current={owner,instance};
    instance.reload();
    return ()=>instance.close();
  },[owner,isLoaded,userId,sessionId,trial]);

  async function loadSiteLanguage(){
    if(reader.current?.owner===owner)await reader.current.instance.reload();
  }
  return (
    <LanguageContext.Provider
      value={{
        trial,allowCreation,
        siteLanguage:current?.siteLanguage||"Türkçe",readingLanguage:current?.readingLanguage||"Türkçe",
        loadingLanguage:!current,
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
