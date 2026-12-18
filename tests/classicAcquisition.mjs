import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const {PGlite}=await import(process.argv[2]?pathToFileURL(process.argv[2]).href:"@electric-sql/pglite");
const db=new PGlite();
try{
 await db.exec("create role anon; create role authenticated; create role service_role bypassrls; create schema storage; create table storage.buckets(id text primary key,name text,public boolean);");
 await db.exec(readFileSync("supabase/migrations/20261204_classic_library.sql","utf8"));
 await db.exec("insert into classic_editions(id,work_id,language,is_original,source_kind,source_ref,price_kurus) values('test-tr','test','tr',false,'private','test',12000)");
 const add=async(id,member="a")=>(await db.query("select add_classic_edition($1,$2) as result",[member,id])).rows[0].result;
 await db.exec("set role service_role");
 for(let i=0;i<2;i++){
   assert.equal(await add("246-en"),"owned");
   assert.equal(await add("test-tr"),"pending");
 }
 assert.equal(await add("test-tr","b"),"pending");
 await db.exec("update classic_editions set price_kurus=0 where id='test-tr'");
 assert.equal(await add("test-tr"),"owned");
 await db.exec("update classic_editions set price_kurus=12000 where id='test-tr'");
 assert.equal(await add("test-tr"),"owned");
 const rows=(await db.query("select member_id,edition_id,status from classic_library order by member_id,edition_id")).rows;
 assert.deepEqual(rows.map(r=>[r.member_id,r.edition_id,r.status]),[["a","246-en","owned"],["a","test-tr","owned"],["b","test-tr","pending"]]);
 await db.exec("reset role; set role authenticated");
 await assert.rejects(add("246-en"),{code:"42501"});
 console.log("PASS · isolated library acquisition, repricing, ownership and permissions");
}finally{await db.close()}
