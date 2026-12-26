import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const {PGlite}=await import(process.argv[2]?pathToFileURL(process.argv[2]).href:"@electric-sql/pglite");
const db=new PGlite();
try{
 await db.exec("create role anon; create role authenticated; create role service_role bypassrls; create schema storage; create table storage.buckets(id text primary key,name text,public boolean);");
 await db.exec(readFileSync("supabase/migrations/20261204_classic_library.sql","utf8"));
 await db.exec(readFileSync("supabase/migrations/20261226_classic_offer.sql","utf8"));
 await db.exec("insert into classic_editions(id,work_id,language,is_original,source_kind,source_ref,price_kurus) values('test-tr','test','tr',false,'private','test',12000)");
 const add=async(id,member="a")=>(await db.query("select add_classic_edition($1,$2) as result",[member,id])).rows[0].result;
 const offer=async(price,id="test-tr")=>(await db.query("select add_classic_offer('c',$1,$2) as result",[id,price])).rows[0].result;
 await db.exec("set role service_role");
 await assert.rejects(offer(0),{code:"P4090"});
 await assert.rejects(offer(null),{code:"P4090"});
 await assert.rejects(offer(0,"unknown"),{code:"P0002"});
 assert.equal((await db.query("select * from classic_library")).rows.length,0);
 assert.equal(await offer(12000),"pending");
 for(let i=0;i<2;i++){
   assert.equal(await add("246-en"),"owned");
   assert.equal(await add("test-tr"),"pending");
 }
 assert.equal(await add("test-tr","b"),"pending");
 await db.exec("update classic_editions set price_kurus=0 where id='test-tr'");
 await assert.rejects(offer(12000),{code:"P4090"});
 assert.equal((await db.query("select status from classic_library where member_id='c'")).rows[0].status,"pending");
 assert.equal(await offer(0),"owned");
 assert.equal(await add("test-tr"),"owned");
 await db.exec("update classic_editions set price_kurus=12000 where id='test-tr'");
 assert.equal(await add("test-tr"),"owned");
 const rows=(await db.query("select member_id,edition_id,status from classic_library order by member_id,edition_id")).rows;
 assert.deepEqual(rows.map(r=>[r.member_id,r.edition_id,r.status]),[["a","246-en","owned"],["a","test-tr","owned"],["b","test-tr","pending"],["c","test-tr","owned"]]);
 await db.exec("reset role; set role authenticated");
 await assert.rejects(add("246-en"),{code:"42501"});
 await assert.rejects(offer(12000),{code:"42501"});
 await db.exec("reset role; set role anon");
 await assert.rejects(offer(12000),{code:"42501"});
 console.log("PASS · isolated library acquisition, repricing, ownership and permissions");
}finally{await db.close()}
