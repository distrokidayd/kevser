import test from "node:test";
import assert from "node:assert/strict";
import {readerHeaders} from "../app/lib/readerReplies.mjs";
import {readerMessages} from "../app/lib/readerMessages.mjs";

test("Özel mesaj API’sinde kimliği yalnız güncel oturum belirler",async()=>{
 const ref="a".repeat(20),origin="https://test.invalid";
 const env={VERCEL_ENV:"preview",KEVSER_READER_MESSAGES:"enabled",KEVSER_READER_RELATIONS:"enabled",
  KEVSER_TEST_SUPABASE_REF:ref,NEXT_PUBLIC_SUPABASE_URL:"https://"+ref+".supabase.co"};
 const calls=[];
 const auth=async()=>({userId:"a",sessionId:"s"});
 const classicDb=()=>({rpc:async(name,args)=>{calls.push({name,args});return {data:{items:[]}}}});
 const request=(body,opts={},headers={})=>readerMessages(new Request(origin+"/api/reader-messages",{
  method:"POST",headers:{origin,...readerHeaders("a","s"),...headers},body:JSON.stringify(body)
 }),{auth,classicDb,env,validId:id=>id==="req",...opts});
 const list={operation:"list",peer:"b",actor:"c"};
 assert.equal((await request(list,{env:{...env,VERCEL_ENV:"production"}})).status,404);
 assert.equal((await request(list,{auth:async()=>({})})).status,401);
 assert.equal((await request(list,{},{origin:"https://else.invalid"})).status,403);
 assert.equal((await request(list,{},readerHeaders("a","old"))).status,409);
 assert.equal((await request(list,{},readerHeaders("c","s"))).status,409);
 assert.equal((await request({...list,peer:"a"})).status,400);
 assert.equal((await request({...list,before:"bad"})).status,400);
 const send={...list,operation:"send",request:"req",body:" Örnek "};
 for(const body of [" ",null,"a".repeat(4001)])assert.equal((await request({...send,body})).status,400);
 assert.equal(calls.length,0);
 assert.equal((await request(list)).headers.get("cache-control"),"private, no-store");
 await request(send);
 assert.deepEqual(calls.map(c=>c.args),[{actor:"a",peer:"b",older_than:null},{actor:"a",peer:"b",request_key:"req",body_text:"Örnek"}]);
});
