import React from "react";
import SealPreview from "../app/components/SealPreview.js";
import SealReturn from "../app/components/SealReturn.js";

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
