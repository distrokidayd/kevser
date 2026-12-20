import {test} from "node:test";
import assert from "node:assert/strict";
import {readerMedia,reportMedia} from "../app/lib/readerMedia.mjs";
const id="00000000-0000-4000-a000-000000000001";
const object="00000000-0000-4000-a000-000000000002";
const report="00000000-0000-4000-a000-000000000003";
const env={KEVSER_PUBLISHER_REVIEW:"enabled",ADMIN_USER_ID:"admin"};
function fixture(kind,change={}){
  const signed=[];
  const rows={
    profiles:{id:"publisher",is_publisher:true},
    reports:{id:report,contribution_id:id,contributions:{id,user_id:"member",book_id:"work",status:"active",type:kind}},
    book_comment_sections:{id,status:"active",type:kind,book_id:"work",user_id:"member"},
    contribution_media:{contribution_id:id,kind,book_id:"work",member_id:"member",object_id:object,edition_id:"1497-en",description:"Metin"},
    classic_editions:{id:"1497-en",book_id:"work",language:"en"}
  };
  for(const [name,patch] of Object.entries(change))Object.assign(rows[name],patch);
  function query(row){
    return {select(){return this},eq(key,value){if(row?.[key]!==value)row=null;return this},maybeSingle(){return {data:row}}};
  }
  return {signed,rows,db:{
    rpc:(name,{p_slug})=>query(p_slug==="platon-devlet"?rows[name]:null),
    from:name=>query(rows[name]),
    storage:{from:bucket=>({createSignedUrl(path,ttl){signed.push([bucket,path,ttl]);return {data:{signedUrl:"test-url"}}}})}
  }};
}
test("İnceleme bağlantısı sadece kararı beklenen yayıncıya verilir",async()=>{
  for(const kind of ["image","audio","video"]){
    const {db,signed}=fixture(kind);
    for(const member of [null,"reader","admin"])assert.equal(await reportMedia(db,report,member,env),null);
    assert.equal(await reportMedia(db,report,"publisher",{}),null);
    assert.equal(await reportMedia(db,id,"publisher",env),null);
    assert.equal(signed.length,0);
    assert.equal((await reportMedia(db,report,"publisher",env)).kind,kind);
    assert.equal(signed.length,1);
  }
  for(const reports of [{reply_id:"reply"},{admin_decision:"closed"},
    {publisher_votes:[{userId:"publisher",decision:"reject"}]},{contribution_id:object}]){
    const {db,signed}=fixture("video",{reports});
    assert.equal(await reportMedia(db,report,"publisher",env),null);
    assert.equal(signed.length,0);
  }
});
test("Askıya alınan medya yalnız açık itirazı inceleyen yöneticiye gösterilir",async()=>{
  const appeal={id:"appeal",status:"pending",contribution_id:id,user_id:"member"};
  const suspended={contributions:{id,user_id:"member",book_id:"work",status:"suspended",type:"video"},
    publisher_votes:["pub1","pub2"].map(userId=>({userId,decision:"approve"})),appeals:[appeal]};
  const {db,signed}=fixture("video",{reports:suspended});
  assert.equal(await reportMedia(db,report,"publisher",env),null);
  assert.equal((await reportMedia(db,report,"admin",env)).kind,"video");
  assert.equal(signed.length,1);
  for(const patch of [{appeals:[]},{appeals:[{...appeal,user_id:"other"}]},
    {appeals:[{...appeal,status:"accepted"}]},{appeals:[{...appeal,admin_decision:"reject"}]},
    {publisher_votes:[]},{admin_decided_at:"2026-12-01"}]){
    const testCase=fixture("video",{reports:{...suspended,...patch}});
    assert.equal(await reportMedia(testCase.db,report,"admin",env),null);
    assert.equal(testCase.signed.length,0);
  }
});
test("Üç medya türünde yalnız ilgili dosya için kısa süreli erişim verilir",async()=>{
  for(const kind of ["video","image","audio"]){
    const {db,signed}=fixture(kind);
    assert.deepEqual(await readerMedia(db,"platon-devlet",id),{kind,url:"test-url",description:"Metin",language:"en"});
    assert.deepEqual(signed,[["kevser-contributions",object,120]]);
  }
});
test("Askıdaki veya başka kitaba, üyeye ya da baskıya bağlı dosya açılmaz",async()=>{
  for(const patch of [{book_comment_sections:{status:"suspended"}},{contribution_media:{member_id:"other"}},
    {contribution_media:{book_id:"other"}},{classic_editions:{book_id:"other"}},{contribution_media:{kind:"image"}}]){
    const {db,signed}=fixture("video",patch);
    assert.equal(await readerMedia(db,"platon-devlet",id),null);
    assert.equal(signed.length,0);
  }
  const {db,signed}=fixture("audio");
  assert.equal(await readerMedia(db,"omerhayyam-rubailer",id),null);
  assert.equal(await readerMedia(db,"platon-devlet",object),null);
  assert.equal(signed.length,0);
});

import {editionRows} from "../app/lib/readerMedia.mjs";
test("Medya ve yanıtlar yalnız kaynak baskıda kalır, tekrarlar sıralamayı bozmaz",async()=>{
 const rows=[{id:"1",type:"audio"},{id:"2",type:"commentary"},{id:"3",type:"video"},{id:"2",type:"commentary"},{id:"4",type:"image"}];
 const db={from(){return this},select(){return this},eq(){return this},in(){return {data:[
   {contribution_id:"1",edition_id:"246-en"},{contribution_id:"3",edition_id:"246-fa"}
 ]}}};
 assert.deepEqual((await editionRows(db,rows,"246-fa")).map(x=>x.id),["2","3"]);
 const threads=rows.map(contributions=>({contributions}));
 assert.deepEqual((await editionRows(db,threads,"246-en",t=>t.contributions)).map(t=>t.contributions.id),["1","2"]);
 assert.deepEqual((await editionRows(db,rows,null)).map(x=>x.id),["1","2","3","4"]);
 await assert.rejects(editionRows({...db,in(){return {error:true}}},rows,"246-fa"),/MEDIA_EDITION/);
});

test("Baskıya ait medya için farklı baskı seçiliyken oynatma bağlantısı üretilmez",async()=>{
  for(const kind of ["audio","video","image"]){
    const {db,signed}=fixture(kind);
    for(const edition of ["1497-grc","", "x".repeat(101)])
      assert.equal(await readerMedia(db,"platon-devlet",id,edition),null);
    assert.equal(signed.length,0);
    assert.equal((await readerMedia(db,"platon-devlet",id,"1497-en")).language,"en");
    assert.equal(signed.length,1);
  }
});

test("İnceleme tekrar açılınca rol ve karar aynı kayıt üzerinde yeniden denetlenir",async()=>{
 const {db,rows,signed}=fixture("audio");
 const read=()=>reportMedia(db,report,"publisher",env);
 assert.equal((await read()).kind,"audio");
 rows.profiles.is_publisher=false;
 assert.equal(await read(),null);
 rows.profiles.is_publisher=true;
 rows.reports.publisher_votes=[{userId:"publisher",decision:"approve"}];
 assert.equal(await read(),null);
 rows.reports.publisher_votes=["one","two"].map(userId=>({userId,decision:"reject"}));
 assert.equal(await read(),null);
 assert.equal(signed.length,1);
});

import {reportFields} from "../app/lib/reportReview.mjs";
test("Yanıt medyası şikâyet ve itirazda yalnız ilgili incelemeciye açılır",async()=>{
 const ref="a".repeat(20);
 const enabled={...env,VERCEL_ENV:"preview",KEVSER_REPLY_MEDIA:"enabled",KEVSER_TEST_SUPABASE_REF:ref,NEXT_PUBLIC_SUPABASE_URL:"https://"+ref+".supabase.co"};
 assert.ok(!reportFields(true,true).includes("media_object"));
 assert.ok(!reportFields(true).includes("media_kind"));
 assert.ok(reportFields(false,true,true).includes("media_object"));
 for(const kind of ["audio","video"]){
   const reply={id,user_id:"member",status:"active",media_kind:kind,media_object:object};
   const {db,signed,rows}=fixture("image",{reports:{contribution_id:null,reply_id:id,discussion_replies:reply}});
   const play=(member="publisher",flags=enabled)=>reportMedia(db,report,member,flags);
   assert.equal(await play("publisher",env),null);
   assert.equal(await play("reader"),null);
   reply.id=object;
   assert.equal(await play(),null);
   reply.id=id;
   assert.equal((await play()).kind,kind);
   reply.status="suspended";
   rows.reports.publisher_votes=["p1","p2"].map(userId=>({userId,decision:"approve"}));
   assert.equal(await play(),null);
   assert.equal(await play("admin"),null);
   rows.reports.appeals=[{id:"appeal",reply_id:id,user_id:"member",status:"pending"}];
   assert.equal((await play("admin")).kind,kind);
   rows.reports.appeals[0].status="accepted";
   assert.equal(await play("admin"),null);
   assert.deepEqual(signed.map(s=>s.slice(1)),[[object,120],[object,120]]);
 }
});
