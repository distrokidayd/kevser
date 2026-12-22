import test from "node:test";
import assert from "node:assert/strict";
import {prepareRoomPhoto,releaseRoomPhoto} from "../app/lib/roomPhoto.mjs";
const id="11111111-1111-1111-1111-111111111111";
const photo=new Blob([Buffer.from([255,216,255,...Array(10).fill(0)])],{type:"image/jpeg"});
function setup(prior,score=400){
 const filters={},uploaded=[],removed=[];
 const bucket={upload(key,bytes,opts){assert.equal(opts.upsert,false);uploaded.push(key);return {}},remove(keys){removed.push(...keys)}};
 const db={from(name){assert.equal(name,"book_room_posts");return this},select(){return this},
   eq(k,v){filters[k]=v;return this},maybeSingle(){return prior},
   rpc(){return {data:score}},storage:{from:()=>bucket}};
 return {run:()=>prepareRoomPhoto(db,"test-member",id,photo),filters,uploaded,removed};
}
test("Duyuru yeniden denenirken eski görsel ikinci kez yüklenmez veya silinmez",async()=>{
 const stub=setup({data:{image_object:id}},0);
 const row=await stub.run();
 assert.deepEqual(stub.filters,{member:"test-member",request_id:id});
 assert.equal(row.object,id);
 assert.equal(row.digest.length,64);
 await releaseRoomPhoto(row,{duplicate:true});
 await releaseRoomPhoto(row,null,{code:"P1404"});
 assert.deepEqual(stub.uploaded,[]);assert.deepEqual(stub.removed,[]);
});
test("Eksik puan, çelişkili istek ve okunamayan kayıt yüklemeyi engeller",async()=>{
 for(const [prior,status] of [[{},403],[{data:{image_object:null}},409],[{error:{}},503]]){
   const stub=setup(prior,399);
   assert.equal((await stub.run()).status,status);
   assert.deepEqual(stub.uploaded,[]);
 }
});
test("Eşzamanlı yüklemede sadece kaybetmiş kopya temizlenir, belirsiz sonuç korunur",async()=>{
 const stub=setup({});
 const a=await stub.run(),b=await stub.run(),c=await stub.run();
 assert.notEqual(a.object,b.object);
 await releaseRoomPhoto(a,{duplicate:false});
 await releaseRoomPhoto(b,{duplicate:true});
 await releaseRoomPhoto(c,null,{code:"NETWORK"});
 assert.deepEqual(stub.removed,[b.object]);
});
