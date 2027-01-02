import Example from "../app/[lang]/mesaj-denemesi/Example.js";
import {Controls} from "../app/components/ReaderPeople.js";

export async function checkMessages({root,button,until,check,q}){
 const main=q("main");
 let finish;
 const previous=window.fetch;
 try{
  window.auth={userId:"a",sessionId:"session",isSignedIn:true,isLoaded:true};
  window.fetch=async(_,opts)=>{
   const {target,operation}=JSON.parse(opts.body);
   if(operation==="follow")await new Promise(resolve=>{finish=resolve});
   return Response.json({following:operation==="follow",relation:target==="b"?"friend":"none"});
  };
  const show=target=>root.render(<Controls userId="a" target={target} kind="member" enabled/>);
  show("b");
  await until(()=>button(main,"Takip et")&&main.innerText.includes("Arkadaşı"),"friend");
  button(main,"Takip et").click();
  await until(()=>finish,"pending follow");
  show("c");
  await until(()=>button(main,"Arkadaş ekle"),"second reader");
  finish();
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  check(button(main,"Arkadaş ekle")&&!main.innerText.includes("Takip ediliyor"),"late follow response leaked");
 }finally{window.fetch=previous}
 root.render(<Example/>);
 await until(()=>q('[role="log"]'),"message example");
 const log=()=>q('[role="log"]').innerText;
 async function write(value){
  const field=q("textarea");
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set.call(field,value);
  field.dispatchEvent(new Event("input",{bubbles:true}));
  await until(()=>!button(main,"Örneğe ekle").disabled,"message draft");
 }
 async function swap(index,name){
  const select=q("select");
  select.value=String(index);
  select.dispatchEvent(new Event("change",{bubbles:true}));
  await until(()=>q("h2").innerText.includes(name),"switch reader");
 }
 await write("Yalnız Deniz");
 button(main,"Örneğe ekle").click();
 await until(()=>log().includes("Yalnız Deniz"),"sent example");
 await write("Gönderilmemiş");
 button(main,"Ekin").click();
 await until(()=>q("h2").innerText.includes("Ekin"),"recipient");
 check(!q("textarea").value&&!log().includes("Yalnız Deniz"),"recipient isolation");
 await swap(1,"Lale");
 check(log().includes("Yalnız Deniz")&&!button(main,"Ekin"),"only friends");
 await write("Deniz yanıtı");
 button(main,"Örneğe ekle").click();
 await until(()=>log().includes("Deniz yanıtı"),"answer");
 await swap(0,"Deniz");
 check(log().includes("Deniz yanıtı"),"receive");
 await swap(2,"Lale");
 check(!q("article")&&!q("textarea").value,"third reader");
}
