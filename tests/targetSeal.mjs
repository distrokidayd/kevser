import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
const {PGlite}=await import(process.argv[2]?pathToFileURL(process.argv[2]).href:"@electric-sql/pglite");
const db=new PGlite();
await db.exec(`
create role anon; create role authenticated; create role service_role;
create table profiles(id text primary key);
create table books(id int primary key,slug text unique not null);
create table user_books(id serial primary key,user_id text,book_id int,seal_code text,verified boolean,created_at timestamp default now());
create table seal_codes(id serial primary key,code text unique,book_id int,is_used boolean default false,used_by text,used_at timestamp);
insert into books values(1,'platon-devlet'),(2,'omerhayyam-rubailer');
insert into seal_codes(code,book_id) values('R',2),('D',1),('R2',2);
`);
for(const file of ["claim_book_seal","target_seal"])await db.exec(readFileSync("supabase/migrations/20261215_"+file+".sql","utf8"));
const claim=async(member,code,slug)=>(await db.query("select claim_target_seal($1,$2,$3) as result",[member,code,slug])).rows[0].result;
assert.equal(await claim("a","R","platon-devlet"),"mismatch");
assert.equal(await claim("a","D",""),"invalid");
assert.equal(await claim("a","?","platon-devlet"),"invalid");
for(const table of ["profiles","user_books","seal_codes where is_used or used_by is not null"])
 assert.equal((await db.query("select * from "+table)).rows.length,0);
assert.equal(await claim("a"," D ","platon-devlet"),"claimed");
assert.equal(await claim("a","D","platon-devlet"),"already");
assert.equal(await claim("b","D","platon-devlet"),"taken");
assert.equal(await claim("b","R","omerhayyam-rubailer"),"claimed");
assert.equal((await db.query("select claim_book_seal('a','R2') as result")).rows[0].result,"claimed");
assert.deepEqual((await db.query("select user_id,book_id from user_books where verified order by id")).rows,
 [{user_id:"a",book_id:1},{user_id:"b",book_id:2},{user_id:"a",book_id:2}]);
assert.equal((await db.query("select has_function_privilege('authenticated','claim_target_seal(text,text,text)','execute') as allowed")).rows[0].allowed,false);
await db.close();
console.log("Targeted and general seal flows OK");
