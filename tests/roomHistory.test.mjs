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
