import {languageNames} from "./classicLabels";
import {languageCode} from "./readingLanguage.mjs";
export async function translateText({ text, sourceLang = "auto", targetLang }) {
  try {
    const target=languageCode(targetLang,languageNames);
    const source=languageCode(sourceLang,languageNames)||"auto";
    if (!text || !target) {
      return {
        success: false,
        error: "Metin ve hedef dil gerekli",
      };
    }

    // 🔥 ÜCRETSİZ API (LibreTranslate public endpoint)
    const res = await fetch("https://libretranslate.de/translate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        q: text,
        source, target,
        format: "text",
      }),
    });

    const data = await res.json();

    if (!res.ok||typeof data.translatedText!=="string"||!data.translatedText.trim()) {
      return {
        success: false,
        error: "Çeviri başarısız",
      };
    }

    return {
      success: true,
      translatedText: data.translatedText,
      provider: "libretranslate_free",
    };
  } catch (error) {
    console.error("Çeviri hatası:", error);

    return {
      success: false,
      error: error.message,
    };
  }
}
