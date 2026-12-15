import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
const {PGlite}=await import(process.argv[2]?pathToFileURL(process.argv[2]).href:"@electric-sql/pglite");
const db=new PGlite();
await db.exec(`
create role anon; create role authenticated; create role service_role;
create table profiles(id text primary key,is_publisher boolean,role text,publisher_status text);
create table publisher_applications(id uuid primary key,user_id text,status text,admin_decision text,admin_decided_by text,admin_decided_at timestamptz,created_at timestamptz);
create table user_notifications(user_id text,title text,message text,type text,is_read boolean,check(user_id<>'rollback'));
insert into profiles(id) values('a'),('b'),('rollback'),('admin');
insert into publisher_applications(id,user_id,status,created_at)
select ('00000000-0000-4000-8000-00000000000'||i)::uuid,u,'pending',now()+i*interval '1 minute'
from (values(1,'a'),(2,'b'),(3,'rollback'),(4,'admin'),(5,'b')) t(i,u);
`);
await db.exec(readFileSync("supabase/migrations/20261215_review_application.sql","utf8"));
const run=async(i,action)=>(await db.query("select kevser_review_application($1,'admin',$2,'Not') as result",["00000000-0000-4000-8000-00000000000"+i,action])).rows[0].result;
assert.equal(await run(1,"other"),"invalid");
assert.equal(await run(1,"approve"),"approved");
assert.equal(await run(1,"reject"),"conflict");
assert.equal(await run(2,"approve"),"conflict");
assert.equal(await run(5,"reject"),"rejected");
assert.equal(await run(4,"approve"),"conflict");
await assert.rejects(run(3,"approve"),e=>e.code==="23514");
assert.deepEqual((await db.query("select id,is_publisher from profiles order by id")).rows.map(r=>r.is_publisher),[true,null,false,null]);
assert.equal((await db.query("select status from publisher_applications where user_id='rollback'")).rows[0].status,"pending");
assert.equal((await db.query("select * from user_notifications where not is_read and message like '%Not'")).rows.length,2);
assert.equal((await db.query("select has_function_privilege('authenticated','kevser_review_application(uuid,text,text,text)','execute') as allowed")).rows[0].allowed,false);
await db.close();
console.log("Publisher review OK");
