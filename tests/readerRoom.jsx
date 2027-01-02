import BookRoom from "../app/components/BookRoom.js";
import {roomFeed} from "../app/lib/roomPrivacy.mjs";

export async function checkRoom({root,button,until,check,q}){
 const panel=()=>q("main dialog[open]");
 const messages=[];
 const eventId="10000000-0000-4000-a000-000000000002";
 let anchored=false,login;
 let unavailable=false;
 window.mockLogin=options=>{if(!panel())login=options};
 let score=0,profileReady=true;
 let repeated=false,following=false,relation="friend",reads=0;
 let history=false,fresh=false,outage=false;
 window.fetch=async(path,options)=>{
  if(path==="/api/reader-relations"){
   const {operation}=JSON.parse(options.body);
   if(operation==="read")reads++;
   if(operation==="follow"||operation==="unfollow")following=operation==="follow";
   if(operation==="request"||operation==="cancel")relation=operation==="request"?"sent":"none";
   return Response.json({following,relation,messages:relation==="friend"});
  }
  if(path==="/api/reader-messages"){
   check(JSON.parse(options.body).peer==="poster","room private recipient");
   return Response.json({items:[{id:"private",body:"Yalnız arkadaş",mine:false,created_at:"2026-01-02T12:03:00Z"}],more:false});
  }
  if(!path.startsWith("/api/book-room"))throw Error("unexpected request");
  if(options.method==="POST"){
   messages.push(Object.fromEntries(options.body));
   return Response.json({ok:true});
  }
  if(outage)return Response.json({},{status:503});
  const kind=new URL(path,location.href).searchParams.get("kind");
  if(kind==="answer"&&unavailable)return Response.json({},{status:404});
  const item={id:"book-event",name:"Örnek Üye",member:"poster",body:"Örnek ileti",created_at:"2026-01-02T12:00:00Z",replies:0};
  if(kind==="event"&&new URL(path,location.href).searchParams.get("anchor")===eventId)anchored=true;
  const items=kind==="answer"?[]:[kind==="event"?{...item,id:eventId,title:"Söyleşi"}:item];
  if(repeated&&kind==="chat")items.push({...item,id:"second-post"});
  if(history){
   for(let i=0;i<18;i++)items.push({...item,id:"older-"+i});
   if(fresh&&!new URL(path,location.href).searchParams.get("before"))
    items.unshift({...item,id:"fresh",body:"Yeni sohbet iletisi"});
  }
  const data=await roomFeed({items,signed:profileReady,more:false,score},window.auth.userId,null);
  return Response.json(data);
 };
 async function enter(userId,points,bookSlug="rubailer",sessionId="test-"+userId){
  score=points;
  window.auth={userId,sessionId:userId?sessionId:null,isLoaded:true,isSignedIn:!!userId};
  const old=q("main button");
  root.render(<BookRoom relations {...window.auth} bookSlug={bookSlug} author="Örnek" title={bookSlug}/>);
  await until(()=>q("main button")&&q("main button")!==old,"room mount");
  q("main button").click();
  await until(()=>panel()?.innerText.includes("Örnek ileti"),"room open");
 }
 function fill(field,value){
  const input=panel().querySelector("[name="+field+"]");
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input),"value").set.call(input,value);
  input.dispatchEvent(new Event("input",{bubbles:true}));
 }
 async function events(){
  button(panel(),"Etkinlik / Duyuru").click();
  await until(()=>panel().querySelector("[data-event]"),"events");
 }
 await enter(null,0);
 check(panel().innerText.includes("***")&&!panel().innerText.includes("Örnek Üye")&&!q("form"),"guest chat");
 const dismissed=new Promise(resolve=>panel().addEventListener("close",resolve,{once:true}));
 panel().querySelector('[aria-label="Kapat"]').click();
 q("main button").click();
 await dismissed;
 await until(()=>panel()?.innerText.includes("Örnek ileti"),"quick reopen");
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 check(panel()?.innerText.includes("Örnek ileti"),"stale close");
 await events();
 check(!button(panel(),"Etkinlik oluştur"),"guest event");
 button(panel(),"giriş yap").click();
 check(!panel(),"guest sign-in clears native dialog");
 q("main button").click();
 await until(()=>panel()?.innerText.includes("***"),"guest privacy after cancelled sign-in");
 check(login.forceRedirectUrl.endsWith("#kitap-sohbeti-event"),"guest events return");
 const original=location.href;
 window.history.replaceState(null,"","/tr/books/omerhayyam/rubailer/tr?baski=246-tr-b");
 panel().querySelector("[data-event]").click();
 await until(()=>button(panel(),"giriş yap")&&panel().innerText.includes("Duyuruyu göster"),"guest answer");
 button(panel(),"giriş yap").click();
 check(login.forceRedirectUrl.endsWith("?baski=246-tr-b#kitap-sohbeti-event-"+eventId)&&login.signUpForceRedirectUrl===login.forceRedirectUrl,"guest answer destination");
 window.history.replaceState(null,"",login.forceRedirectUrl);
 window.auth={userId:"returning",sessionId:"test-returning",isLoaded:true,isSignedIn:true};
 root.render(<BookRoom relations {...window.auth} bookSlug="rubailer" author="Örnek" title="rubailer"/>);
 await until(()=>panel()?.innerText.includes("Duyuruyu göster")&&q("textarea"),"resume event answer");
 check(anchored&&!location.hash&&!messages.length,"verify event before answer");
 fill("body","Yarım kalan yanıt");
 await until(()=>panel().innerText.includes("taslak"),"answer draft");
 unavailable=true;
 const closed=new Promise(resolve=>panel().addEventListener("close",resolve,{once:true}));
 panel().querySelector('[aria-label="Kapat"]').click();
 await closed;
 q("main button").click();
 await until(()=>panel()?.innerText.includes("artık görüntülenemiyor"),"removed event");
 check(!q("form")&&!panel().innerText.includes("Söyleşi")&&q("textarea")?.readOnly&&q("textarea").value==="Yarım kalan yanıt","no stale event or submission");
 unavailable=false;
 button(panel(),"Yeniden dene").click();
 await until(()=>q("form textarea")?.value==="Yarım kalan yanıt"&&!panel().innerText.includes("artık görüntülenemiyor"),"draft after retry");
 window.history.replaceState(null,"",login.forceRedirectUrl.slice(0,-1)+"3");
 root.render(<BookRoom key="missing" relations {...window.auth} bookSlug="rubailer" author="Örnek" title="rubailer"/>);
 await until(()=>panel()?.innerText.includes("Duyuru bulunamadı")&&panel().querySelector("[data-event]"),"missing event fallback");
 check(!q("textarea")&&!messages.length,"no reply to unrelated event");
 window.history.replaceState(null,"",original);
 delete window.mockLogin;
 profileReady=false;
 await enter("incomplete",0);
 check(!button(panel(),"giriş yap")&&!q("form")&&panel().innerText.includes("***")&&!panel().innerText.includes("Örnek Üye"),"missing profile privacy");
 check(panel().querySelector('a[href="/tr/profile"][target="_blank"]'),"profile shortcut");
 await events();
 check(!button(panel(),"Etkinlik oluştur"),"no event without profile");
 profileReady=true;
 button(panel(),"Profili tekrar kontrol et").click();
 await until(()=>panel()?.innerText.includes("Örnek Üye")&&button(panel(),"Etkinlik oluştur"),"profile refresh without signing in again");
 await enter("new",0);
 check(panel().innerText.includes("Örnek Üye"),"signed member");
 await events();
 button(panel(),"Etkinlik oluştur").click();
 await until(()=>panel().innerText.includes("Eksik puan 400"),"zero score");
 check(!panel().querySelector("form"),"zero event");
 panel().querySelector("[data-event]").click();
 await until(()=>q("textarea"),"answer form");
 fill("body","Kitap sorusu");
 button(panel(),"Gönder").click();
 await until(()=>messages.length===1&&!q("textarea").value,"answer");
 check(messages[0].kind==="answer"&&messages[0].event===eventId&&messages[0].body==="Kitap sorusu","answer payload");
 await enter("reader",399);
 await events();
 button(panel(),"Etkinlik oluştur").click();
 await until(()=>panel().innerText.includes("Eksik puan 1."),"399");
 score=400;
 button(panel(),"Puanı yenile").click();
 await until(()=>panel().innerText.includes("Etkinlik oluşturabilirsiniz"),"400");
 button(panel(),"Etkinlik oluştur").click();
 await until(()=>q("[name=title]"),"event form");
 fill("title","Haftalık okuma");
 fill("body","Pazartesi buluşalım.");
 fill("link","http://example.invalid/");
 await until(()=>button(panel(),"Gönder").disabled,"invalid link");
 fill("link","https://example.invalid/");
 await until(()=>!button(panel(),"Gönder").disabled,"valid link");
 button(panel(),"Gönder").click();
 await until(()=>messages.length===2&&!q("[name=title]"),"event");
 check(messages[1].kind==="event"&&messages[1].title==="Haftalık okuma"&&messages[1].book==="rubailer","event payload");
 await enter("reader",400,"devlet");
 fill("body","Devlet taslağı");
 await until(()=>q("main button").textContent.includes("1 taslak"),"draft badge");
 await events();
 check(button(panel(),"Kitap Grubu").textContent.includes("1 taslak"),"chat draft tab");
 button(panel(),"Kitap Grubu").click();
 await until(()=>q("textarea")?.value==="Devlet taslağı","same room draft");
 await enter("reader",400,"rubailer");
 check(!q("textarea").value&&!q("main button").textContent.includes("taslak"),"book boundary");
 fill("body","Rubailer taslağı");
 await until(()=>q("main button").textContent.includes("1 taslak"),"draft before session change");
 await enter("reader",400,"rubailer","second");
 check(!q("textarea").value&&!q("main button").textContent.includes("taslak"),"session boundary");
 fill("body","Yeni ileti");
 button(panel(),"Gönder").click();
 await until(()=>messages.length===3&&!q("textarea").value,"new room post");
 check(messages[2].book==="rubailer"&&messages[2].body==="Yeni ileti"&&!q("main button").textContent.includes("taslak"),"correct room and cleared badge");
 panel().querySelector("article summary").click();
 await until(()=>button(panel(),"Özel mesaj"),"friend actions from room");
 const trigger=button(panel(),"Özel mesaj");
 const nested=()=>panel()?.querySelector("dialog[open]");
 trigger.focus();trigger.click();
 await until(()=>nested()?.innerText.includes("Yalnız arkadaş"),"private message in room");
 check(getComputedStyle(nested().querySelector("strong")).color===getComputedStyle(nested()).color,"private header contrast");
 button(nested(),"Kapat").click();
 check(panel()?.open&&!nested()&&document.activeElement===trigger,"back to friend");
 trigger.click();
 await until(()=>nested()?.querySelector("textarea"),"private reopen");
 repeated=true;relation="none";reads=0;
 await enter("next-reader",0);
 check(!nested()&&!panel().innerText.includes("Yalnız arkadaş")&&!panel().querySelector("details[open]"),"room private session boundary");
 const [first,second]=panel().querySelectorAll("article");
 first.querySelector("summary").click();
 second.querySelector("summary").click();
 await until(()=>button(first,"Takip et")&&button(second,"Takip et"),"same member controls");
 check(reads===1,"one relationship read per member");
 button(first,"Takip et").click();
 await until(()=>button(second,"Takip ediliyor"),"follow mirrored");
 button(second,"Arkadaş ekle").click();
 await until(()=>button(first,"İsteği geri al"),"friend request mirrored");
 button(first,"İsteği geri al").click();
 await until(()=>button(second,"Arkadaş ekle"),"cancel mirrored");
 button(second,"Takip ediliyor").click();
 await until(()=>button(first,"Takip et"),"unfollow mirrored");
 history=true;
 const schedule=window.setInterval;
 let poll;
 try{
  window.setInterval=(fn,ms,...args)=>{
   if(ms===15000)poll=fn;
   return schedule(fn,ms,...args);
  };
  await enter("reading",0);
  const older=panel().querySelector('[data-post="older-8"]');
  older.scrollIntoView({block:"center"});
  const top=older.getBoundingClientRect().top;
  fresh=true;
  await poll();
  await until(()=>button(panel(),"Yeni mesajlar"),"hold while reading history");
  check(Math.abs(older.getBoundingClientRect().top-top)<2,"room reading position");
  fresh=false;
  await enter("reading-menu",0);
 }finally{window.setInterval=schedule}
 fill("body","Okurken yazdığım");
 const menu=panel().querySelector("article details");
 menu.querySelector("summary").click();
 await until(()=>button(menu,"Takip et"),"reading member menu");
 outage=true;
 await poll();
 await until(()=>panel().innerText.includes("yenilenemedi"),"room outage");
 check(menu.isConnected&&menu.open&&panel().querySelector("textarea").value==="Okurken yazdığım","outage keeps draft and menu");
 outage=false;
 panel().scrollTop=0;
 fresh=true;
 await poll();
 await until(()=>button(panel(),"Yeni mesajlar"),"hold new posts with a menu open");
 check(!panel().innerText.includes("yenilenemedi"),"room recovered");
 check(menu.open&&menu.isConnected&&!panel().innerText.includes("Yeni sohbet iletisi"),"menu held at top");
 button(panel(),"Yeni mesajlar").click();
 await until(()=>panel().innerText.includes("Yeni sohbet iletisi"),"read new posts");
 check(panel().querySelector("textarea").value==="Okurken yazdığım","draft after refresh");
}
