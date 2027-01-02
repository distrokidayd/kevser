import React from "react";
import SealPreview from "../app/components/SealPreview.js";
import SealReturn from "../app/components/SealReturn.js";
import CopyLinks from "../app/components/CopyLinks.js";
import BookSections from "../app/components/BookSections.js";

export async function checkSeal({root,button,until,check,q}){
 root.render(<SealPreview lang="tr" target={{title:"Devlet",id:"1497"}} styles={{}}/>);
 await until(()=>q("#muhur-ekle"),"seal panel");
 const panel=q("#muhur-ekle");
 async function choose(label,result){
  button(panel,label).click();
  await until(()=>panel.textContent.includes(result),label);
 }
 await choose("Rubailer","Nüsha eklenmedi");
 check(!panel.querySelector("li"),"wrong book");
 await choose("Eski Yunanca","1 nüsha · Oy gücü ×4");
 check(panel.querySelector('a[href^="/tr/books/platon/devlet/grc"]'),"Greek book link");
 await choose("Eski Yunanca","zaten deneme kitaplığınızda");
 await choose("İngilizce","2 nüsha · Oy gücü ×4");
 check(panel.querySelector('a[href^="/tr/books/platon/devlet/en"]'),"English book link");
 await choose("Sıfırla","Deneme sıfırlandı");
 check(!panel.querySelector("li"),"reset seals");

 const house="aaaaaaaa-1111-4000-8000-111111111111",book="b".repeat(32);
 const publisher=id=>root.render(<div style={{width:360}}><SealPreview lang="tr" target={{id:"pub-"+house+"-"+id,title:"Kıyı",author:"Deniz"}} styles={{}}/></div>);
 publisher(book);
 await until(()=>q("#muhur-ekle output")?.textContent==="70 × 1 = 70 puan","publisher initial");
 button(document,"örnek mührünü ekle").click();
 await until(()=>q("#muhur-ekle output")?.textContent==="70 × 4 = 280 puan","publisher seal");
 check(q("#muhur-ekle").textContent.includes("yanıta etkisi 70 puandır"),"reply weight");
 check(q("#muhur-ekle a").getAttribute("href")==="/tr/publishers/"+house+"/"+book,"publisher return");
 const slider=q("#muhur-ekle input[type=range]");
 Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(slider,"100");
 slider.dispatchEvent(new Event("input",{bubbles:true}));
 await until(()=>q("#muhur-ekle output")?.textContent==="100 × 4 = 400 puan","publisher max");
 check(q("#muhur-ekle").scrollWidth<=360,"publisher narrow layout");
 button(document,"Sıfırla").click();
 await until(()=>q("#muhur-ekle output")?.textContent==="70 × 1 = 70 puan","publisher reset");
 button(document,"örnek mührünü ekle").click();
 await until(()=>q("#muhur-ekle output")?.textContent==="70 × 4 = 280 puan","publisher reapply");
 publisher("c".repeat(32));
 await until(()=>q("#muhur-ekle output")?.textContent==="70 × 1 = 70 puan","publisher isolation");
 const copy={book_slug:"pub-"+house+"-"+book,verified:true};
 root.render(<CopyLinks lang="tr" copy={copy} styles={{}} label="Kitap sayfasına dön"/>);
 await until(()=>q("main")?.querySelectorAll("a").length===3,"publisher copy shortcuts");
 const base="/tr/publishers/"+house+"/"+book;
 const links=[...q("main").querySelectorAll("a")];
 for(const [i,suffix] of ["","?sekme=katkilar#kitap-bolumleri","?sekme=ceviriler#kitap-bolumleri"].entries()){
  let destination;
  links[i].addEventListener("click",e=>{e.preventDefault();destination=e.currentTarget.getAttribute("href")});
  links[i].click();
  check(destination===base+suffix,"verified publisher copy destination");
 }
 root.render(<CopyLinks lang="tr" copy={{...copy,verified:false}} styles={{}}/>);
 await until(()=>!q("main a"),"unverified publisher copy");

 for(const [editionId,translations,recording] of [["246-tr-b",false,false],["246-tr-b",true,false],["246-tr-b",false,true],[undefined,true,false]]){
  root.render(<BookSections editionId={editionId} showTranslations={translations} recording={recording}/>);
  await until(()=>q('#kitap-bolumleri [aria-current]')?.textContent===(translations?"Çeviriler":"Katkılar"),"active book tab");
  const targets=[...q("#kitap-bolumleri").querySelectorAll("a:not([aria-current])")];
  check(targets.length===(recording?1:2),"recording avoids leaving tab");
  for(const [i,link] of targets.entries()){
   let url;
   link.addEventListener("click",e=>{e.preventDefault();url=new URL(e.currentTarget.href)},{once:true});
   link.click();
   check(url.searchParams.get("baski")===(editionId??null)&&url.hash==="#kitap-bolumleri"&&
    url.searchParams.get("sekme")===(translations?"katkilar":"ceviriler")&&
    link.target===(recording||i?"_blank":""),"preserve edition and tab destination");
  }
 }

 const original=window.fetch;
 let hasBook=false,required=true,message="",unexpected=false;
 window.fetch=async(path,options)=>{
  if(path!=="/api/check-user-book"||JSON.parse(options.body).book_slug!=="platon-devlet"){
   unexpected=true;
   throw Error("Unexpected request");
  }
  return Response.json({ok:true,member:"demo",book_slug:"platon-devlet",hasBook});
 };
 try{
  root.render(<SealReturn member="demo" sessionId="fake" slug="platon-devlet" required busy={false}
   setRequired={value=>required=value} setMessage={value=>message=value} url="/tr/profile#muhur-ekle"/>);
  await until(()=>button(document,"Mührü yeniden kontrol et"),"recheck seal");
  button(document,"Mührü yeniden kontrol et").click();
  await until(()=>document.body.textContent.includes("doğrulanmış mühür bulunamadı"),"missing seal");
  check(required&&!message,"no premature approval");
  hasBook=true;
  window.dispatchEvent(new Event("focus"));
  await until(()=>!required&&message.includes("ayrıca onaylayın"),"seal return");
  check(!unexpected,"only recheck on return");
 }finally{window.fetch=original}
}
