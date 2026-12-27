import React from "react";
import Catalog from "../app/components/IllustratedCatalog.js";

export async function checkCatalog({root,button,until,check,q}){
 window.auth={isLoaded:true,isSignedIn:false};
 const editions=[["1497","grc"],["1497","en"],["246","tr"]].map(([work_id,language])=>({
   work_id,language,is_original:language==="grc",id:work_id+"-"+language,price_kurus:0
 }));
 const link=path=>q('article a[href^="/tr/books/'+path+'"]');
 const filter=label=>button(q("main section"),label);
 const search=value=>{
  const field=q('main input[type="search"]');
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(field,value);
  field.dispatchEvent(new Event("input",{bubbles:true}));
 };
 root.render(<Catalog lang="tr" editions={editions} localLanguage="tr"/>);
 await until(()=>link("platon/devlet/grc"),"original edition");
 filter("English").click();
 await until(()=>link("platon/devlet/en"),"translated edition");
 filter("Türkçe").dispatchEvent(new MouseEvent("click",{bubbles:true,ctrlKey:true}));
 await until(()=>link("omerhayyam/rubailer/tr")&&link("platon/devlet/en"),"two languages");
 search("Platon");
 await until(()=>!link("omerhayyam/rubailer/tr")&&link("platon/devlet/en"),"author");
 root.render(<Catalog key="popular" popular lang="tr" editions={[]} localLanguage="tr"/>);
 await until(()=>link("ekin-tuna/kiyida-bir-ev/tr"),"popular detail");
 filter("Öykü").click();
 await until(()=>!link("ada-ural/ruzgarin-defteri/tr"),"genre");
 filter("Çoklu seçim").click();
 await until(()=>filter("Çoklu seçim").ariaPressed==="true","multi");
 filter("English").click();
 await until(()=>!q("main article"),"no English stories");
 filter("Türkçe").click();
 await until(()=>link("ekin-tuna/kiyida-bir-ev/tr"),"touch languages");
 check(filter("English").ariaPressed==="true","keep English");
 button(q("main"),"Seçimi temizle").click();
 await until(()=>link("ada-ural/ruzgarin-defteri/tr"),"clear filters");
}
