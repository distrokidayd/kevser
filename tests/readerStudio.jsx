import React from "react";
import Studio from "../app/publishers/Studio.js";

export async function checkStudio({root,button,until,check,q},examples){
 for(const replies of examples){
  const single=replies.entries.length===1;
  const other=single?"dizi":"devam";
  root.render(<Studio key={other} account="tasarim-onizlemesi" lang="tr" demo reviewSample sampleReplies={replies}/>);
  await until(()=>q('a[target="_blank"][href="?yanit='+other+'"]'),"compare replies");
  const panel=q("ol details aside").closest("section");
  function verify(){
   const aside=panel.querySelector("ol details aside");
   check(aside.closest("details").querySelector("summary").textContent.includes("İki ayrı gök"),"reply parent");
   const authors=[...aside.querySelectorAll("article strong")].map(a=>a.textContent);
   check(authors.join("|")===(single?"Okur B · Devam iletisi":"Okur A · Yanıt|Okur B · Yanıta yanıt"),"author order");
   check(!panel.textContent.includes("Taslakta bulunmaması"),"excluded reply");
   check(panel.textContent.includes("Gök, su durulunca")===!single,"original visibility");
  }
  verify();
  button(panel,"3. baskı").click();
  await until(()=>panel.querySelector("details aside")?.closest("details").open===false,"previous edition");
  panel.querySelector("details aside").closest("details").querySelector("summary").click();
  await until(()=>panel.querySelector("details aside").offsetHeight>0,"reopen contribution");
  verify();
  button(panel,"2. baskı").click();
  await until(()=>button(panel,"2. baskı").ariaPressed==="true","restore edition");
  verify();
 }

 const show=id=>{
  window.auth={isLoaded:true,isSignedIn:true,userId:id,sessionId:"preview-"+id};
  root.render(<Studio account="tasarim-onizlemesi" lang="tr" demo/>);
 };
 const action=label=>button(document,label);
 const ready=()=>action("Plana al")?.disabled===false;
 show("studio-a");
 await until(()=>!q("ol details aside")&&ready(),"studio desk");
 action("Plana al").click();
 await until(()=>action("5 gün uzat")&&document.body.innerText.includes("15 günlük plan"),"start plan");
 action("5 gün uzat").click();
 const extended=()=>document.body.innerText.includes("20 günlük plan")&&!action("5 gün uzat");
 await until(extended,"one extension");
 show("studio-b");
 await until(()=>ready()&&!action("Planı tamamla"),"separate plan");
 show("studio-a");
 await until(extended,"restore extended plan");
 const confirmBefore=window.confirm;
 try{
  let asked=false;
  window.confirm=()=>{asked=true;return false};
  action("Planı tamamla").click();
  check(asked&&extended(),"cancel finish");
  window.confirm=()=>true;
  action("Planı tamamla").click();
  await until(()=>!action("Planı tamamla")&&document.body.innerText.includes("Plan tamamlandı"),"finish plan");
 }finally{window.confirm=confirmBefore}
}
