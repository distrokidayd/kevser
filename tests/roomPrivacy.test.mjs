import test from "node:test";
import assert from "node:assert/strict";
import {exampleRoom,roomPerson,roomFeed,roomSessionMatches} from "../app/lib/roomPrivacy.mjs";
const feed={signed:true,score:410,items:[{id:"a",member:"author",name:"Ad",body:"Metin",handle:"private",image_object:"secret"}]};
const db=visible=>({from(){return this},select(){return this},eq(){return this},in(){return {data:[{member:"author",handle:"public_name",visible}]}}});
test("Misafir kitap grubu ve duyurularda kimlik, profil, puan almaz",async()=>{
 for(const [data,user] of [[feed,null],[{...feed,signed:false},"viewer"]]){
   const result=await roomFeed(data,user,db(true));
   assert.deepEqual(JSON.parse(JSON.stringify(result.items)),[{id:"a",name:"***",body:"Metin"}]);
   assert.equal(result.score,null);
 }
});
test("Üye adı görür, profil bağlantısı yalnız açık sayfada gösterilir",async()=>{
 const result=await roomFeed(feed,"viewer",db(true));
 assert.equal(result.items[0].handle,"public_name");
 assert.ok(!roomSessionMatches(result,null)&&!roomSessionMatches(result,"other"));
 assert.ok(roomSessionMatches(result,"viewer"));
 for(const source of [db(false),null,{}]){
   const [row]=(await roomFeed(feed,"viewer",source)).items;
   assert.equal(row.name,"Ad");
   assert.ok(!("handle" in row)&&!("image_object" in row));
 }
});

import {roomScoreWarning} from "../app/lib/roomPrivacy.mjs";
test("Duyuru için güncel 400 puan gerekir, sıfır puanlı üye yanıt verebilir",()=>{
 for(const value of [400,401])assert.equal(roomScoreWarning("event",value),"");
 for(const value of [399,0,-1,null,undefined,"400",Infinity])assert.match(roomScoreWarning("event",value),/400 profil puanı/);
 assert.match(roomScoreWarning("event",399),/Eksik puan 1\./);
 for(const kind of ["answer","chat"])assert.equal(roomScoreWarning(kind,0),"");
});

test("Sohbet kişi menüsü açılmadan ilişki sorgusu başlatmaz, gizlenen sayfaya bağlantı bırakmaz",async()=>{
 const page=await roomFeed(feed,"viewer",db(true));
 const [item]=page.items;
 assert.deepEqual(roomPerson(page,item,"viewer",false),{name:"Ad"});
 assert.deepEqual(roomPerson(page,item,"viewer",true),{name:"Ad",target:"author",href:"/@public_name"});
 for(const viewer of [null,"other"])assert.equal(roomPerson(page,item,viewer,true),null);
 for(const profiles of [db(false),null,{}]){
   const updated=await roomFeed(feed,"viewer",profiles);
   assert.deepEqual(roomPerson(updated,updated.items[0],"viewer",true),{name:"Ad",target:"author"});
 }
 assert.equal(roomPerson({...page,signed:false},item,"viewer",true),null);
});

test("Örnek odada sohbet ve etkinlik yanıtları ayrılır, misafir yerel mesajları görmez",()=>{
 const rows=[{id:"local-0",kind:"chat",body:"Merhaba"},{id:"local-1",kind:"answer",body:"Katılırım"}];
 const events=exampleRoom("event","demo",rows);
 assert.equal(events.items[0].replies,1);
 assert.match(roomScoreWarning("event",events.score),/400/);
 assert.equal(roomScoreWarning("answer",events.score),"");
 assert.deepEqual(exampleRoom("answer","demo",rows).items.map(x=>x.body),["Katılırım"]);
 assert.equal(exampleRoom("chat","demo",rows).items[0].body,"Merhaba");
 assert.deepEqual(exampleRoom("chat",null,rows).items.map(x=>x.name),["***"]);
 assert.equal(exampleRoom("answer",null,rows).items.length,0);
 assert.equal(exampleRoom("event",null,rows).items[0].replies,0);
});

import {watchRoomVisibility,visibleRoom} from "../app/lib/roomPrivacy.mjs";
test("Sekme ve tarayıcı geçmişi dönüşünde sohbet yeniden doğrulanır",()=>{
 const doc=new EventTarget(),win=new EventTarget(),states=[];
 const stop=watchRoomVisibility(doc,win,value=>states.push(value));
 doc.hidden=true;doc.dispatchEvent(new Event("visibilitychange"));
 win.dispatchEvent(new Event("pagehide"));win.dispatchEvent(new Event("pageshow"));
 doc.hidden=false;doc.dispatchEvent(new Event("visibilitychange"));
 win.dispatchEvent(new Event("pagehide"));win.dispatchEvent(new Event("pageshow"));
 stop();win.dispatchEvent(new Event("pagehide"));doc.dispatchEvent(new Event("visibilitychange"));
 assert.deepEqual(states,[true,false,false,false,true,false,true]);
});
test("Oturum, kitap, bölüm veya görünürlük değişince eski oda formu ve puanı kapalıdır",()=>{
 for(const kind of ["chat","event","answer"]){
   const query="book=rubailer&kind="+kind;
   const prior={...feed,viewer:"one",query};
   assert.equal(visibleRoom(prior,query,"one",true),prior);
   for(const viewer of [null,"two"])assert.equal(visibleRoom(prior,query,viewer,true),null);
   assert.equal(visibleRoom(prior,query,"one",false),null);
   assert.equal(visibleRoom(null,query,"one",true),null);
   assert.equal(visibleRoom(prior,"book=devlet&kind="+kind,"one",true),null);
   assert.equal(visibleRoom(prior,query+"&event=other","one",true),null);
 }
});

import {currentRoomProfile} from "../app/lib/roomPrivacy.mjs";
test("Sohbet menüsünde gizlenen, devredilen veya değişen Suhuf adresi tekrar doğrulanır",async()=>{
 const item={id:"abc",member:"owner",handle:"old"};
 const page={signed:true,viewer:"me",query:"book=b&kind=answer&before=older&event=e",items:[item]};
 const check=(data,ctrl=new AbortController())=>currentRoomProfile(page,item,"me",async(url,opts)=>{
   assert.equal(url,"/api/book-room?book=b&kind=answer&event=e&anchor=abc");
   assert.equal(opts.cache,"no-store");
   assert.deepEqual(opts.headers,{"x-kevser-member":"me","x-kevser-session":"current"});
   return {ok:true,json:async()=>data};
 },ctrl.signal,"current");
 assert.equal(await check({...page,items:[{...item,handle:"new"}]}),"/@new");
 for(const data of [{...page,signed:false},{...page,viewer:"someone"},{...page,items:[]},
   ...[{handle:null},{member:"other"},{id:"other"},{handle:"../old"}].map(p=>({...page,items:[{...item,...p}]}))])
   assert.equal(await check(data),null);
 const closed=new AbortController();closed.abort();
 assert.equal(await check(page,closed),null);
 assert.equal(await currentRoomProfile(page,item,null,()=>assert.fail(),closed.signal),null);
});

import {matchesReader,readerHeaders} from "../app/lib/readerReplies.mjs";
test("Sohbet hesabı aynı olsa da eski oturum ve misafir isteği adları açamaz",async()=>{
 const session={userId:"reader",sessionId:"new"};
 for(const headers of [readerHeaders("reader","old"),readerHeaders("someone","new"),{}])
   assert.equal(matchesReader(new Headers(headers),session),false);
 const guest=await roomFeed({signed:true,score:540,items:[{id:"a",member:"owner",name:"Örnek",handle:"user",body:"Merhaba"}]},null,null);
 assert.equal(guest.items[0].name,"***");
 assert.equal(guest.score,null);
 assert.equal(guest.viewer,null);
 assert.equal("member" in guest.items[0]||"handle" in guest.items[0],false);
});

test("Puan düşerse açık etkinlik taslağı bekler, yanıt hakkı etkilenmez",()=>{
 const warnings=[400,399,null,0,401].map(score=>roomScoreWarning("event",score,true));
 assert.equal(warnings[0],"");
 for(const warning of warnings.slice(1,-1))assert.match(warning,/Taslağınız bu pencerede/);
 assert.equal(warnings.at(-1),"");
 assert.equal(roomScoreWarning("answer",0,true),"");
 assert.doesNotMatch(roomScoreWarning("event",0,false),/Taslağınız/);
});

import {roomPollExpired,roomPostOutcome} from "../app/lib/roomPrivacy.mjs";
test("Gönderimden önceki oda sorgusu eski adları, puanı veya listeyi geri getiremez",()=>{
 for(const [ok,response,expected] of [[false,{sessionChanged:true},"session"],[false,{refreshScore:true},"score"],[true,{ok:true},"sent"],[false,{},"failed"]]){
   const generation={current:0},ctrl=new AbortController();
   const old=roomPollExpired(generation,ctrl.signal);
   assert.equal(old(),false);
   assert.equal(roomPostOutcome(generation,ok,response),expected);
   assert.equal(old(),expected!=="failed");
   const fresh=roomPollExpired(generation,ctrl.signal);
   assert.equal(fresh(),false);
   ctrl.abort();
   assert.equal(fresh(),true);
 }
});
