import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {balance,cast,newDay} from "../app/lib/voteDemo.mjs";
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
create table book_selection_entries(contribution_id uuid primary key);
create table discussion_threads(id uuid primary key default gen_random_uuid(),contribution_id uuid unique,started_by text);
create table discussion_replies(id uuid primary key default gen_random_uuid(),thread_id uuid,user_id text,content text);
insert into profiles values('a'),('b');
insert into books(slug) values('devlet'),('rubailer');
create table classic_editions(id text primary key,book_id uuid);
insert into classic_editions select 'edition',id from books where slug='devlet';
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
let state=newDay();
async function compare(slug,value){
 const factor=slug==='devlet'?4:1;
 const result=await one("select book_vote('a',id,"+value+",book_vote('a',id)) v from contributions where content='"+slug+"'");
 state=cast(state,slug,factor,value);
 assert.deepEqual(result,{positive:state.positive,negative:state.negative,score:state.votes[slug].score});
 const {day,...actual}=await vote(slug);
 const {day:period,...expected}=balance(state,slug,factor);
 assert.deepEqual(actual,expected);
}
await compare('devlet',70);
await compare('rubailer',30);
await assert.rejects(compare('rubailer',31),e=>e.code==='P1103');
assert.throws(()=>cast(state,'rubailer',1,31));
await compare('rubailer',-100);
await compare('devlet',50);
await db.exec("update vote_allowances set day=day-1;update contribution_votes set vote_day=vote_day-1");
state=newDay(state);
await compare('devlet',60);
assert.equal(state.positive,90);
await compare('devlet',40);
assert.equal(state.positive,100);
await compare('devlet',-70);
await compare('devlet',20);
assert.equal(state.negative,100);
for(const action of actions('devlet'))assert.ok(await one(action));
await assert.rejects(one("select book_vote('a',id) v from contributions where type='translation'"),e=>e.code==="P1101");
await db.exec("insert into book_selection_entries select id from contributions where content='devlet'");
await assert.rejects(vote("devlet"),e=>e.code==="P1101");
assert.equal(await one("select has_table_privilege('authenticated','active_book_seals','select') v"),false);
await db.close();
console.log("Seal rights OK");
