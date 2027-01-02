// node tests/readerMessages.memory.mjs ../kevser-pg-test/package/dist/index.cjs
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
const {PGlite}=createRequire(import.meta.url)(process.argv[2]?resolve(process.argv[2]):"@electric-sql/pglite");
const db=new PGlite();
const run=async(a,b,text=null,token=null,cursor=null)=>
 (await db.query("select public.reader_conversation($1,$2,$3,$4,$5) as result",[a,b,text,token,cursor])).rows[0].result;
try{
 await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
 create table public.profiles(id text primary key);
 create table public.books(author text);
 insert into public.profiles values ('a'),('b'),('c');`);
 for(const name of ["readerRelations","readerMessages"])
  await db.exec(readFileSync("supabase/staging/"+name+".sql","utf8"));
 await db.exec("insert into reader_connections(sender,recipient,accepted) values ('b','a',true),('a','c',false)");
 for(const role of ["anon","authenticated"]){
  await db.exec("set role "+role);
  await assert.rejects(run("a","b"),{code:"42501"});
  await assert.rejects(db.query("select * from reader_messages"),{code:"42501"});
  await db.exec("reset role");
 }
 await db.exec("set role service_role");
 for(const pair of [["a","a"],["c","a"],["c","b"]]){
  await assert.rejects(run(...pair),{code:"42501"});
  await assert.rejects(run(...pair,"ileti",randomUUID()),{code:"42501"});
 }
 const token=randomUUID();
 const sent=await run("a","b","Merhaba",token);
 assert.deepEqual(await run("a","b","Merhaba",token),sent);
 await assert.rejects(run("a","b","Farklı",token),{code:"22023"});
 await assert.rejects(run("a","b","  ",randomUUID()),{code:"23514"});
 await run("b","a","Selam",randomUUID());
 assert.deepEqual((await run("a","b")).items.map(m=>m.mine),[true,false]);
 const page=await run("b","a");
 assert.deepEqual(page.items.map(m=>m.mine),[false,true]);
 assert.deepEqual(Object.keys(page.items[0]).sort(),["body","created_at","id","mine"]);
 await db.exec("update reader_connections set accepted=true where recipient='c'");
 assert.deepEqual((await run("c","a")).items,[]);
 await assert.rejects(run("a","c",null,null,sent.id),{code:"22023"});
 await assert.rejects(run("a","c","Merhaba",token),{code:"22023"});
 for(let i=0;i<50;i++)await run("a","b","Örnek "+i,randomUUID());
 const latest=await run("b","a");
 assert.equal(latest.items.length,50);
 assert.equal(latest.more,true);
 assert.deepEqual(await run("b","a",null,null,latest.items[0].id),page);
 await db.exec("delete from reader_connections where sender='b'");
 await assert.rejects(run("a","b"),{code:"42501"});
 await assert.rejects(run("b","a","Son",randomUUID()),{code:"42501"});
 console.log("PASS: private pair, roles, pending, retries, isolation, pagination, revocation");
}finally{await db.close()}
