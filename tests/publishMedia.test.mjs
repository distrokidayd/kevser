import {test} from "node:test";
import assert from "node:assert/strict";
import {publishMedia,contributionDayStart} from "../app/lib/publishMedia.mjs";

function draft(type="audio/wav",bytes="RIFF1234WAVEdata"){
  const form=new FormData();
  form.set("member","member");
  form.set("file",new Blob([bytes],{type}),"test");
  form.set("edition","1497-en");form.set("book","platon-devlet");
  form.set("section","Kitap I");form.set("note","Açıklama");
  return form;
}
function setup({sealed=true,reject,race=false,otherEdition=false,usage={data:[]}}={}){
  const uploads=[],removed=[],calls=[];
  const rows={books:{slug:"platon-devlet",id:"work"},classic_editions:{book_id:"work",id:"1497-en"},
    active_book_seals:sealed?{user_id:"member",book_id:"work",copy_id:"copy"}:null};
  const db={
    from(name){
      if(name==="contributions")return {
        select(k){assert.equal(k,"id");return this},
        eq(k,v){assert.equal(k,"user_id");assert.equal(v,"member");return this},
        gte(k,v){assert.equal(k,"created_at");assert.ok(Date.parse(v));return this},
        limit(n){assert.equal(n,3);return usage}
      };
      let row=rows[name];
      return {select(){return this},limit(){return this},eq(k,v){if(row?.[k]!==v)row=null;return this},
        maybeSingle(){return {data:row}}};
    },
    storage:{from(name){
      assert.equal(name,"kevser-contributions");
      return {upload(id,bytes,opts){assert.equal(opts.upsert,false);uploads.push(id);return {}},
        remove(ids){removed.push(...ids)}};
    }},
    rpc(name,args){
      assert.equal(name,"register_media_entry");calls.push(args);
      if(reject)return {error:{code:reject}};
      rows.contribution_media={book_id:"work",member_id:args.p_member,digest:args.p_digest,
        edition_id:otherEdition?"1497-grc":args.p_edition,contribution_id:"comment",object_id:race?"existing":args.p_object};
      return {data:"comment"};
    }
  };
  return {db,uploads,removed,calls};
}
test("Ses, görsel ve video ilgili baskıda tek kez kaydedilir",async()=>{
  for(const [kind,form] of [["audio",draft()],["image",draft("image/webp","RIFF1234WEBP")],
    ["video",draft("video/mp4",new Uint8Array([0,0,0,12,102,116,121,112,109,112,52,50]))]]){
    const {db,uploads,calls,removed}=setup();
    assert.deepEqual(await publishMedia(db,"member",form),{status:200,duplicate:false});
    assert.deepEqual(await publishMedia(db,"member",form),{status:200,duplicate:true});
    assert.equal(uploads.length,1);assert.equal(calls.length,1);assert.equal(removed.length,0);
    const [args]=calls;
    assert.equal(args.p_kind,kind);assert.equal(args.p_edition,"1497-en");
    assert.equal(args.p_content,"Kitap I\n\nAçıklama");assert.match(args.p_digest,/^[0-9a-f]{64}$/);
  }
});
test("Başka baskıdaki dosya aynı anda veya daha sonra gönderildiğinde ikinci kayıt yapılmaz",async()=>{
  const {db,uploads,removed,calls}=setup({race:true,otherEdition:true});
  for(let i=0;i<2;i++){
    const result=await publishMedia(db,"member",draft());
    assert.equal(result.status,409);
    assert.match(result.error,/başka bir baskısına/);
  }
  assert.equal(calls.length,1);
  assert.equal(uploads.length,1);
  assert.deepEqual(removed,uploads);
});
test("Mühür, baskı, boyut ve biçim aktarım öncesinde kontrol edilir",async()=>{
  const {db,uploads}=setup({sealed:false});
  assert.equal((await publishMedia(db,"member",draft())).status,403);
  const wrong=draft();wrong.set("edition","246-fa");
  assert.equal((await publishMedia(db,"member",wrong)).status,400);
  assert.equal((await publishMedia(db,"member",draft("image/png"))).status,415);
  assert.equal((await publishMedia(db,"member",draft("audio/wav",new Uint8Array(3145729)))).status,413);
  assert.deepEqual(uploads,[]);
});
test("Kesin ret ve eşzamanlı tekrarda yalnız yeni nesne temizlenir, belirsiz yanıtta korunur",async()=>{
  for(const [reject,status] of [["P1001",403],["P1002",429],["network",503],[null,200]]){
    const {db,removed,uploads}=setup({reject,race:true});
    const result=await publishMedia(db,"member",draft());
    assert.equal(result.status,status);
    if(status===200)assert.equal(result.duplicate,true);
    assert.deepEqual(removed,status===503?[]:uploads);
  }
});
test("İstanbul gece yarısında ortak katkı günü değişir",()=>{
 assert.equal(contributionDayStart(new Date("2026-12-31T20:59:59Z")),"2026-12-30T21:00:00.000Z");
 assert.equal(contributionDayStart(new Date("2026-12-31T21:00:00Z")),"2026-12-31T21:00:00.000Z");
});
test("Kota doluysa ya da sorgu başarısızsa depolamaya yazılmaz",async()=>{
 for(const [usage,status] of [[{data:[{},{},{}]},429],[{error:true},503]]){
   const {db,uploads,calls}=setup({usage});
   assert.equal((await publishMedia(db,"member",draft())).status,status);
   assert.equal(uploads.length+calls.length,0);
 }
});
test("Aynı medya tekrarı son hak kullanılmış olsa da başarılı sayılır",async()=>{
 const usage={data:[{},{}]};
 const {db,uploads}=setup({usage});
 await publishMedia(db,"member",draft());
 usage.data.push({});
 assert.equal((await publishMedia(db,"member",draft())).duplicate,true);
 assert.equal(uploads.length,1);
});

test("Medya katkısında farklı, eksik veya çift hesap bilgisi depolamadan önce reddedilir",async()=>{
 const form=draft();
 assert.equal((await publishMedia(null,"another",form)).status,409);
 form.append("member","another");
 assert.equal((await publishMedia(null,"member",form)).status,409);
 form.delete("member");
 assert.equal((await publishMedia(null,"member",form)).status,409);
});

import {contributionAllowance} from "../app/lib/publishMedia.mjs";
test("Daily allowance follows the authenticated member across books and resets at Istanbul midnight",async()=>{
 const calls=[];
 const db={from(table){assert.equal(table,"contributions");return this},select(){return this},
   eq(k,v){assert.equal(k,"user_id");assert.equal(v,"sample");return this},
   gte(k,v){assert.equal(k,"created_at");calls.push(v);return this},
   limit(n){assert.equal(n,3);return {data:calls.length===1?[1,2,3]:[]}}};
 assert.equal(await contributionAllowance(db,null),null);
 assert.deepEqual(await contributionAllowance(db,"sample",new Date("2026-12-25T20:59:59Z")),{remaining:0,renewIn:1000});
 assert.deepEqual(await contributionAllowance(db,"sample",new Date("2026-12-25T21:00:00Z")),{remaining:3,renewIn:86400000});
 assert.deepEqual(calls,["2026-12-24T21:00:00.000Z","2026-12-25T21:00:00.000Z"]);
 db.limit=()=>({error:true});
 assert.equal(await contributionAllowance(db,"sample"),null);
});
