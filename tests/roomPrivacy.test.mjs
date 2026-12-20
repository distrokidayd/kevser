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
