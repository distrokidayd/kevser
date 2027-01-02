import Example from "../app/[lang]/mesaj-denemesi/Example.js";
import {Controls} from "../app/components/ReaderPeople.js";
import SocialInbox from "../app/components/SocialInbox.js";

export async function checkMessages({root,button,until,check,q}){
 const main=q("main");
 let finish;
 const previous=window.fetch;
 try{
  window.auth={userId:"a",sessionId:"session",isSignedIn:true,isLoaded:true};
  let access=true,lost=false,release,offline=false;
  const requests=[];
  const posted=[];
  window.fetch=async(path,opts)=>{
   if(path==="/api/reader-messages"){
    if(offline)throw TypeError("offline");
    const data=JSON.parse(opts.body);
    check(data.peer==="b"&&opts.headers["x-kevser-session"]==="session"&&opts.headers["x-kevser-member"]==="a","private session");
    if(!access)return Response.json({},{status:403});
    if(data.operation==="send"){
     requests.push(data.request);
     if(!posted.some(m=>m.id===data.request))posted.push({id:data.request,body:data.body,mine:true,created_at:"2027-01-01T10:00:00Z"});
     if(lost){lost=false;throw Error("lost response")}
     return Response.json({id:data.request});
    }
    if(release===null)await new Promise(resolve=>{release=resolve});
    const end=data.before?posted.findIndex(m=>m.id===data.before):posted.length;
    return Response.json({items:posted.slice(Math.max(0,end-50),end),more:end>50});
   }
   const {target,operation}=JSON.parse(opts.body);
   if(operation==="list"){
    const friends=JSON.parse(opts.body).tab==="friends";
    return Response.json({viewer:"a",messages:friends,rows:[{kind:"member",target:"b",name:"Deniz"}]});
   }
   if(operation==="follow")await new Promise(resolve=>{finish=resolve});
   return Response.json({following:operation==="follow",relation:target==="b"?"friend":"none",messages:true});
  };
  const show=target=>root.render(<Controls userId="a" target={target} kind="member" enabled/>);
  show("b");
  await until(()=>button(main,"Takip et")&&main.innerText.includes("Arkadaşı"),"friend");
  const schedule=window.setInterval;
  let poll;
  try{
   window.setInterval=(fn,ms,...args)=>{
    if(ms===15000)poll=fn;
    return schedule(fn,ms,...args);
   };
   button(main,"Özel mesaj").click();
   await until(()=>q("dialog[open] textarea")&&poll,"private composer");
  }finally{window.setInterval=schedule}
  const input=q("dialog[open] textarea");
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set.call(input,"Kitap üzerine");
  input.dispatchEvent(new Event("input",{bubbles:true}));
  await until(()=>!button(main,"Mesajı gönder").disabled,"ready");
  input.focus();
  offline=true;
  await poll();
  await until(()=>main.innerText.includes("yenilenemedi"),"private outage");
  check(document.activeElement===input&&input.value==="Kitap üzerine","private draft and focus");
  offline=false;
  await poll();
  await until(()=>!main.innerText.includes("yenilenemedi"),"private recovery");
  button(main,"Mesajı gönder").click();
  await until(()=>q("dialog[open]").innerText.includes("Kitap üzerine"),"sent");
  check(posted.length===1&&!input.value,"single send");
  lost=true;
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set.call(input,"Tekrar dene");
  input.dispatchEvent(new Event("input",{bubbles:true}));
  await until(()=>!button(main,"Mesajı gönder").disabled,"retry ready");
  button(main,"Mesajı gönder").click();
  await until(()=>main.innerText.includes("doğrulanamadı"),"lost response");
  await poll();
  await until(()=>q("textarea")?.value==="Tekrar dene","recover after lost response");
  check(main.innerText.includes("doğrulanamadı")&&requests.length===2,"keep warning until manual check");
  button(main,"Yenile").click();
  await until(()=>q("textarea")?.value==="Tekrar dene"&&!button(main,"Mesajı gönder").disabled&&!main.innerText.includes("doğrulanamadı"),"kept draft");
  button(main,"Mesajı gönder").click();
  await until(()=>requests.length===3&&!q("textarea").value,"retry complete");
  check(requests[1]===requests[2]&&posted.length===2,"retry does not duplicate");
  posted.push({id:"reply",body:"Okudum",mine:false,created_at:"2027-01-01T10:01:00Z"});
  await poll();
  await until(()=>button(main,"Yeni mesajlar"),"new message indicator");
  check(!main.innerText.includes("Okudum"),"poll preserves reading position");
  button(main,"Yeni mesajlar").click();
  await until(()=>main.innerText.includes("Okudum"),"show latest message");
  for(let i=0;i<75;i++)posted.push({id:"p"+i,mine:false,body:"İleti "+i+" Kitap üzerine ".repeat(5),created_at:"2027-01-01T11:00:00Z"});
  button(main,"Yenile").click();
  await until(()=>button(main,"Daha eski mesajlar"),"history paging");
  const history=q('dialog [role="log"]');
  const atEnd=()=>Math.abs(history.scrollHeight-history.clientHeight-history.scrollTop)<2;
  check(history.scrollHeight>history.clientHeight&&atEnd(),"newest visible");
  history.scrollTop=100;
  const anchor=history.children[1],top=anchor.getBoundingClientRect().top;
  const composer=q("dialog[open] textarea");
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set.call(composer,"Henüz göndermedim");
  composer.dispatchEvent(new Event("input",{bubbles:true}));
  await until(()=>!button(main,"Mesajı gönder").disabled,"paging draft");
  offline=true;
  for(const [label,warning] of [["Yenile","yenilenemedi"],["Daha eski mesajlar","Eski mesajlar yüklenemedi"]]){
   button(main,label).click();
   await until(()=>main.innerText.includes(warning),"failed "+label);
   check(history.children.length===50&&Math.abs(anchor.getBoundingClientRect().top-top)<2,"offline reading position");
   check(composer.isConnected&&composer.value==="Henüz göndermedim"&&requests.length===3,"offline draft");
  }
  offline=false;
  await poll();
  check(main.innerText.includes("Eski mesajlar yüklenemedi"),"poll cannot confirm missing history");
  button(main,"Daha eski mesajlar").click();
  await until(()=>history.children.length===78,"older page");
  check(!main.innerText.includes("Eski mesajlar yüklenemedi")&&composer.value==="Henüz göndermedim","older retry");
  check(Math.abs(anchor.getBoundingClientRect().top-top)<2,"anchor moved");
  posted.push({id:"last",mine:false,body:"Son ileti",created_at:"2027-01-01T11:30:00Z"});
  await poll();
  await until(()=>button(main,"Yeni mesajlar"),"update while reading");
  check(Math.abs(anchor.getBoundingClientRect().top-top)<2,"poll moved reader");
  button(main,"Yeni mesajlar").click();
  await until(()=>history.innerText.includes("Son ileti")&&atEnd(),"latest visible after refresh");
  access=false;
  await poll();
  await until(()=>main.innerText.includes("erişilemiyor")&&!q("textarea"),"friendship ended while open");
  check(!history.children.length&&!button(main,"Mesajı gönder")&&!button(main,"Daha eski mesajlar"),"revoked private controls");
  access=true;
  await poll();
  await until(()=>q("textarea")&&history.innerText.includes("Son ileti"),"authorized page restored on poll");
  check(!main.innerText.includes("erişilemiyor")&&!button(main,"Yeni mesajlar")&&requests.length===3,"no automatic resend");
  release=null;
  button(main,"Yenile").click();
  await until(()=>release,"in-flight page");
  window.dispatchEvent(new Event("pagehide"));
  await until(()=>!q("textarea")&&!main.innerText.includes("Kitap üzerine"),"hide private messages");
  access=false;
  window.dispatchEvent(new Event("pageshow"));
  await until(()=>main.querySelector("dialog").innerText.includes("erişilemiyor"),"revoked");
  release();
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  check(!q("textarea")&&!main.innerText.includes("Kitap üzerine"),"revoked clears history");
  button(main,"Kapat").click();
  button(main,"Takip et").click();
  await until(()=>finish,"pending follow");
  show("c");
  await until(()=>button(main,"Arkadaş ekle"),"second reader");
  check(!button(main,"Özel mesaj"),"no composer for strangers");
  finish();
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  check(button(main,"Arkadaş ekle")&&!main.innerText.includes("Takip ediliyor"),"late follow response leaked");
  access=true;
  root.render(<SocialInbox member="a" sessionId="session"/>);
  await until(()=>button(main,"Kabul et"),"pending profile request");
  check(!button(main,"Özel mesaj"),"no private contact from pending list");
  button(main,"Arkadaşlarım").click();
  await until(()=>button(main,"Özel mesaj"),"profile friends");
  button(main,"Özel mesaj").click();
  await until(()=>q("dialog[open]")?.innerText.includes("Son ileti"),"profile conversation");
  check(q("dialog[open]").innerText.includes("Deniz")&&requests.length===3,"same private history without send");
  button(main,"Kapat").click();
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
