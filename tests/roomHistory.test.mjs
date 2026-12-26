import test from "node:test";
import assert from "node:assert/strict";
import {eventPosition,restoreEvent} from "../app/lib/roomHistory.mjs";

test("Yanıtlardan dönünce önceki sayfa ve kaymış duyuru düğmesi korunur",()=>{
 const button={dataset:{event:"abc"},offsetHeight:40,getBoundingClientRect:()=>({top:top-panel.scrollTop})};
 let top=1030;
 const panel={scrollTop:720,clientHeight:550,getBoundingClientRect:()=>({top:10}),querySelectorAll:()=>[button]};
 const pages=["first","older"];
 const position=eventPosition(panel,button,pages);
 pages.pop();
 assert.deepEqual(position.cursors,["first","older"]);
 panel.scrollTop=0;
 top+=150;
 assert.equal(restoreEvent(panel,position),button);
 assert.equal(panel.scrollTop,870);
 panel.clientHeight=200;
 restoreEvent(panel,position);
 assert.equal(panel.scrollTop,1010);
 panel.querySelectorAll=()=>[];
 restoreEvent(panel,position);
 assert.equal(panel.scrollTop,720);
});

import {roomDraftKey,updateRoomDraft} from "../app/lib/roomHistory.mjs";
test("Sohbet, etkinlik görseli ve her duyurunun yanıtı ayrı tutulur",()=>{
 const key=(kind,id)=>roomDraftKey("member","book",kind,id);
 const photo=new Blob(["sample"]);
 let state=updateRoomDraft(new Map(),key("chat"),{body:"Kitap"});
 state=updateRoomDraft(state,key("event"),{title:"Buluşma",photo});
 state=updateRoomDraft(state,key("answer","first"),{body:"Yanıt"});
 assert.equal(state.get(key("event")).photo,photo);
 assert.equal(state.get(key("answer","second")),undefined);
 assert.equal(state.get(roomDraftKey("other","book","chat")),undefined);
 assert.equal(state.get(roomDraftKey("member","other","chat")),undefined);
 const sent=updateRoomDraft(state,key("answer","first"),null);
 assert.equal(sent.size,2);
 assert.equal(sent.get(key("chat")).body,"Kitap");
 assert.equal(updateRoomDraft(sent,key("event"),{photo:null}).get(key("event")).title,"Buluşma");
});

import {readingCursor} from "../app/lib/roomHistory.mjs";
test("Yeni mesajlar son görünen mesajı sayfa dışına itmez",()=>{
 const rows=Array.from({length:53},(_,i)=>({id:String(53-i)}));
 const before=readingCursor("50",rows.slice(0,50),220);
 assert.equal(before,"51");
 const kept=rows.slice(rows.findIndex(r=>r.id===before)+1);
 assert.equal(kept[0].id,"50");
 assert.equal(kept.at(-1).id,"1");
 for(const [id,y] of [["50",0],["53",100],["removed",80],[null,5]])
   assert.equal(readingCursor(id,rows,y),null);
});

import {eventContext,answerLabel} from "../app/lib/roomHistory.mjs";
test("Yanıt sayfasında duyuru içeriği korunur, üye bilgileri kopyalanmaz",()=>{
 const visible={id:"1",title:"Okuma",body:"Pazartesi",has_image:true,starts_at:null,venue:"Salon",link:"https://example.org"};
 assert.deepEqual(eventContext({...visible,member:"internal",name:"example",handle:"member",replies:8}),visible);
});
test("Yanıt taslağı yalnız ilgili üye, kitap ve duyuruda işaretlenir",()=>{
 const key=roomDraftKey("u","b","answer","1");
 const saved=updateRoomDraft(new Map(),key,{body:"Merhaba"});
 const item={id:"1",replies:2};
 assert.equal(answerLabel(saved,"u","b",item),"2 yanıt · Taslağa dön →");
 for(const [member,book,id] of [[null,"b","1"],["v","b","1"],["u","c","1"],["u","b","2"]])
   assert.equal(answerLabel(saved,member,book,{...item,id}),"2 yanıt →");
 assert.equal(answerLabel(updateRoomDraft(saved,key,null),"u","b",item),"2 yanıt →");
});

import {readingWindow} from "../app/lib/roomHistory.mjs";
test("Bir turda en az 50 yeni ileti gelirse eski okuma başlangıcı sunucudan istenir",()=>{
 const page={items:Array.from({length:50},(_,i)=>({id:String(100-i)})),more:true};
 assert.deepEqual(readingWindow("50",page,120),{anchor:"50"});
 assert.deepEqual(readingWindow("12",page,120),{anchor:"12"});
 assert.deepEqual(readingWindow("51",page,120),{before:"52"});
 assert.equal(readingWindow("50",page,0),null);
 assert.equal(readingWindow("50",{...page,more:false},50),null);
});

import {roomBookmark,restoreRoomPost} from "../app/lib/roomHistory.mjs";
test("Sekme dönüşünde sabit başlık altındaki uzun iletinin okunan satırı korunur",()=>{
 let shift=0;
 const panel={scrollTop:320,getBoundingClientRect:()=>({top:10}),
   querySelector:()=>({getBoundingClientRect:()=>({bottom:80})}),
   querySelectorAll:()=>[["a",100,380],["b",390,1020]].map(([post,y,end])=>({
     dataset:{post,name:"özel"},getBoundingClientRect:()=>({top:y+shift-panel.scrollTop,bottom:end+shift-panel.scrollTop})}))};
 const mark=roomBookmark(panel,"book=test&kind=chat");
 assert.deepEqual(mark,{query:"book=test&kind=chat",first:"a",id:"b",top:320,offset:60});
 panel.scrollTop=0;
 assert.equal(roomBookmark(panel,mark.query),null);
 shift=150;restoreRoomPost(panel,mark);assert.equal(panel.scrollTop,470);
 shift=200;restoreRoomPost(panel,mark);assert.equal(panel.scrollTop,520);
 panel.querySelectorAll=()=>[];
 restoreRoomPost(panel,mark);assert.equal(panel.scrollTop,320);
 assert.equal(roomBookmark(panel,mark.query),null);
});

import {eventPreview} from "../app/lib/roomHistory.mjs";
test("Etkinlik önizlemesi yerel kalır, bağlantıdan yalnız hedefi gösterir",()=>{
 const draft={title:" Buluşma ",body:" Okuma ",venue:" Salon ",link:"https://example.test:8443/join?code=private",photo:{name:"photo.jpg"},member:"sample"};
 const time="2026-12-26T16:00:00Z";
 assert.deepEqual(eventPreview(draft,time),{title:"Buluşma",body:"Okuma",venue:"Salon",starts_at:time,destination:"example.test:8443",invalidLink:false});
 assert.equal(eventPreview({}).invalidLink,false);
 for(const link of ["http://example.test","https://","https://user@example.test","https://a b","javascript:void(0)"]){
   assert.equal(eventPreview({link}).invalidLink,true);
 }
});

import {returningWindow} from "../app/lib/roomHistory.mjs";
test("Yanıtlardan dönüşte 50. duyuru yeni paylaşımlar yüzünden kaybolmaz",()=>{
 const old=Array.from({length:50},(_,i)=>({id:"event-"+i}));
 const button={dataset:{event:old.at(-1).id},getBoundingClientRect:()=>({top:300})};
 const panel={scrollTop:5000,getBoundingClientRect:()=>({top:0})};
 const back=eventPosition(panel,button,[],old[0].id);
 const latest={items:[{id:"new"},...old.slice(0,49)],more:true};
 assert.deepEqual(returningWindow(back,latest),{before:"new"});
 assert.deepEqual(returningWindow(back,{items:[{id:"new"}],more:true}),{anchor:"event-0"});
 assert.equal(returningWindow(back,{items:old,more:false}),null);
 assert.equal(returningWindow({...back,cursors:["previous"]},latest),null);
 assert.equal(returningWindow(null,latest),null);
});

import {roomScope} from "../app/lib/roomHistory.mjs";
test("Büyütme sohbeti korur, yeni oturum, hesap, kitap ve örnek görünüm taslakları ayırır",()=>{
 const room={userId:"a",sessionId:"s1",bookSlug:"rubailer",sample:false};
 const key=roomScope(room);
 assert.equal(roomScope({...room,hidden:true}),key);
 for(const change of [{userId:null},{userId:"b"},{sessionId:"s2"},{bookSlug:"devlet"},{sample:true}]){
   assert.notEqual(roomScope({...room,...change}),key);
 }
});
