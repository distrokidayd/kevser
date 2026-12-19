import {editionSuffix} from "./editionReturn.mjs";
export const languageNames = {tr:"Türkçe",en:"English",fa:"فارسی",grc:"Ἑλληνική",it:"Italiano",de:"Deutsch",fr:"Français",ar:"العربية",es:"Español",pt:"Português",nl:"Nederlands",ru:"Русский",uk:"Українська",pl:"Polski",el:"Ελληνικά",la:"Latina",sv:"Svenska",he:"עברית",bn:"বাংলা",ur:"اردو",hi:"हिन्दी",zh:"中文",ja:"日本語",ko:"한국어",id:"Bahasa Indonesia",ms:"Bahasa Melayu",th:"ไทย",vi:"Tiếng Việt"};
export const priceText = price => new Intl.NumberFormat("tr-TR",{style:"currency",currency:"TRY"}).format(price/100);
export function countryLanguage(country){
  if(!/^[A-Z]{2}$/.test(country||""))return null;
  return new Intl.Locale("und-"+country).maximize().language;
}
function slug(value){
 return value.toLocaleLowerCase("tr").normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ı","i").replace(/[’']/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
}
export const workPaths=Object.fromEntries(works.map(b=>[b.id,[b.id==="246"?"omerhayyam":slug(b.author),slug(b.title)]]));
export function workUrl(lang,id,language,edition){
 return "/"+[lang,"books",...workPaths[id],language].map(encodeURIComponent).join("/")+editionSuffix(id,language,edition);
}
import works from "./klasikler.json";
