export const turYollari = ["ibrahim-milleti-suhuflari", "klasikler", "populer-kitaplar"];

const diller = {
  tr: ["İbrahim Milleti Suhufları", "Klasikler", "Popüler Kitaplar"],
  en: ["Scrolls of Abraham", "Classics", "Popular Books"],
  ar: ["صحف إبراهيم", "الكتب الكلاسيكية", "الكتب الرائجة"],
  de: ["Die Schriften Abrahams", "Klassiker", "Beliebte Bücher"],
  fr: ["Les Feuillets d’Abraham", "Classiques", "Livres populaires"],
  es: ["Las páginas de Abraham", "Clásicos", "Libros populares"],
  ru: ["Свитки Авраама", "Классика", "Популярные книги"],
  fa: ["صحف ابراهیم", "آثار کلاسیک", "کتاب‌های پرطرفدار"],
  ur: ["صحفِ ابراہیم", "کلاسیکی کتب", "مقبول کتابیں"],
  zh: ["亚伯拉罕的书卷", "经典著作", "热门图书"],
  id: ["Suhuf Ibrahim", "Karya Klasik", "Buku Populer"],
  ms: ["Suhuf Ibrahim", "Karya Klasik", "Buku Popular"],
};
const tercihler = { Türkçe:"tr", English:"en", العربية:"ar", Deutsch:"de", Français:"fr", Español:"es", Русский:"ru", فارسی:"fa", اردو:"ur", 中文:"zh", "Bahasa Indonesia":"id", Malay:"ms" };

export function turBasliklari(lang, tercih) {
  return diller[lang === "tr" ? tercihler[tercih] || lang : lang] || diller.tr;
}
