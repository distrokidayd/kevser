import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
const {PGlite}=await import(process.argv[2]?pathToFileURL(process.argv[2]).href:"@electric-sql/pglite");
const db=new PGlite();
await db.exec(`
create role anon;create role authenticated;create role service_role;
create table profiles(id text primary key);
create table books(id uuid default gen_random_uuid() primary key,slug text unique);
create table user_books(id serial primary key,user_id text,book_id uuid,verified boolean,seal_code text);
create table seal_codes(code text primary key,book_id uuid,used_by text,is_used boolean,language_code text,product_number text);
create table contributions(id uuid primary key default gen_random_uuid(),book_id uuid,user_id text,content text,type text,status text default 'active',source_language text,created_at timestamp default now());
create table contribution_votes(contribution_id uuid,user_id text,value int check(value<>0),primary key(contribution_id,user_id));
create table discussion_threads(id uuid primary key default gen_random_uuid(),contribution_id uuid unique,started_by text);
create table discussion_replies(id uuid primary key default gen_random_uuid(),thread_id uuid,user_id text,content text);
insert into profiles values('a'),('b');
insert into books(slug) values('devlet'),('rubailer');
insert into contributions(book_id,user_id,type,content) select id,'b','commentary',slug from books;
insert into user_books(user_id,book_id,verified,seal_code) select 'a',id,true,'D' from books;
insert into seal_codes(code,book_id,used_by,is_used) select 'D',id,'a',true from books where slug='devlet';
`);
for(const file of ['active_book_seals','book_vote','submit_book_comment','suggest_translation','discussion_reply'])
 await db.exec(readFileSync("supabase/migrations/20261215_"+file+".sql","utf8"));
const one=async sql=>(await db.query(sql)).rows[0].v;
const vote=slug=>one("select book_vote('a',id) v from contributions where content='"+slug+"'");
const actions=slug=>[
 "select submit_book_comment('a','"+slug+"','Tahlil') v",
 "select suggest_translation('a','"+slug+"','edition','Asıl','1','Türkçe','Öneri') v",
 "select join_book_discussion('a',id,null,'Yanıt',gen_random_uuid()) v from contributions where content='"+slug+"'"
];
async function deny(slug){
 assert.equal((await vote(slug)).factor,1);
 for(const action of actions(slug))await assert.rejects(one(action),e=>e.code==="P1001");
}
await deny('rubailer');
for(const change of ["used_by='b'","used_by=null","is_used=false"]){
 await db.exec("update seal_codes set is_used=true,used_by='a';update seal_codes set "+change);
 await deny('devlet');
}
await db.exec("update seal_codes set is_used=true; update user_books set verified=false");
await deny('devlet');
await db.exec("update user_books set verified=true");
assert.equal((await vote('devlet')).factor,4);
assert.deepEqual(await one("select book_vote('a',id,70,book_vote('a',id)) v from contributions where content='devlet'"),{positive:30,negative:100,score:280});
for(const action of actions('devlet'))assert.ok(await one(action));
assert.equal(await one("select has_table_privilege('authenticated','active_book_seals','select') v"),false);
await db.close();
console.log("Seal rights OK");
