import {test} from "node:test";
import assert from "node:assert/strict";
import {readerMedia} from "../app/lib/readerMedia.mjs";
const id="00000000-0000-4000-a000-000000000001";
const object="00000000-0000-4000-a000-000000000002";
function fixture(kind,change={}){
  const signed=[];
  const rows={
    book_comment_sections:{id,status:"active",type:kind,book_id:"work",user_id:"member"},
    contribution_media:{contribution_id:id,kind,book_id:"work",member_id:"member",object_id:object,edition_id:"1497-en",description:"Metin"},
    classic_editions:{id:"1497-en",book_id:"work",language:"en"}
  };
  for(const [name,patch] of Object.entries(change))Object.assign(rows[name],patch);
  function query(row){
    return {select(){return this},eq(key,value){if(row?.[key]!==value)row=null;return this},maybeSingle(){return {data:row}}};
  }
  return {signed,db:{
    rpc:(name,{p_slug})=>query(p_slug==="platon-devlet"?rows[name]:null),
    from:name=>query(rows[name]),
    storage:{from:bucket=>({createSignedUrl(path,ttl){signed.push([bucket,path,ttl]);return {data:{signedUrl:"test-url"}}}})}
  }};
}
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
