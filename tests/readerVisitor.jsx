import Suhuf from "../app/components/Suhuf.js";

export async function checkVisitor({root,button,until,check,q}){
 window.auth={userId:"reader",sessionId:"trial",isLoaded:true,isSignedIn:true};
 const items=Array.from({length:8},(_,i)=>({key:"item"+i,section:"comments",title:"Katkı "+i,body:"Metin "+i,added:"2026-01-0"+(i+1)}));
 items.push({key:"published",section:"posts",title:"Yayımlanan yazı",published:true,kind:"note",body:"Okuma"});
 items.push({key:"draft",section:"posts",title:"Özel taslak",published:false,kind:"note",body:"Açık değil"});
 const page={name:"Deneme",handle:"testokur",tabs:["posts","comments","answers"],visible:true,hidden:[]};
 let unexpected=0;
 window.fetch=async(path,opts)=>{
  if(path!=="/api/suhuf"||opts.method){unexpected++;throw Error("unexpected request")}
  return Response.json({offline:true,page,items});
 };
 root.render(<Suhuf/>);
 const main=q("main");
 const select=title=>button(main,title).click();
 const tabs=()=>[...main.querySelectorAll("nav button")].map(b=>b.textContent).join("/");
 const settings=()=>[...main.querySelectorAll("summary")].find(s=>s.textContent.includes("Sayfamı düzenle"));
 await until(()=>settings(),"Suhuf editor");
 settings().click();
 q('[aria-label="Katkılar yukarı"]').click();
 await until(()=>tabs()==="Katkılar/Suhuf/Yanıtlar","tab order");
 const setting=name=>[...main.querySelectorAll("label")].find(l=>l.textContent.trim()===name).querySelector("input");
 setting("Yanıtlar").click();
 await until(()=>tabs()==="Katkılar/Suhuf","hide tab");
 button(q("nav"),"Katkılar").click();
 await until(()=>q("#comments-item7"),"owner contributions");
 q("#comments-item7 input[type=checkbox]").click();
 select("Ziyaretçi olarak gör");
 await until(()=>button(main,"Düzenleyiciye dön"),"preview");
 check(tabs()==="Katkılar/Suhuf"&&!q("#comments-item7")&&q("#comments-item6"),"hidden contribution");
 select("Tümünü göster");
 await until(()=>q("#comments-item0"),"last contribution");
 check(!q("#comments-item7")&&main.querySelectorAll("article").length===7,"hidden after expand");
 button(q("nav"),"Suhuf").click();
 await until(()=>q("#posts-published"),"public post");
 check(!q("#posts-draft")&&!main.innerText.includes("Özel taslak"),"draft privacy");
 select("Düzenleyiciye dön");
 await until(()=>settings(),"return to editing");
 settings().click();
 setting("Sayfam herkese açık olsun").click();
 select("Ziyaretçi olarak gör");
 await until(()=>main.innerText.includes("Sayfa gizli."),"private profile");
 check(!q("main nav")&&!q("main article")&&!unexpected,"private view");
}
