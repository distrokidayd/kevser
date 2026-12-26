import {editionShelf} from "../app/lib/editionShelf.mjs";
// Isolated PostgreSQL only. Pass a path to the PGlite module as the first argument.
import assert from "node:assert/strict";
import {roundImpact} from "../app/lib/roundImpact.mjs";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const {PGlite}=await import(process.argv[2]?pathToFileURL(process.argv[2]).href:"@electric-sql/pglite");
const db=new PGlite();
await db.exec(`
create role anon;create role authenticated;create role service_role;
create table books(id uuid primary key default gen_random_uuid(),slug text,title text);
create table user_notifications(user_id text,title text,message text,type text,is_read boolean);
create table profiles(id text primary key,username text);
create table contributions(id uuid primary key default gen_random_uuid(),user_id text,book_id uuid,
 type text default 'commentary',content text,created_at timestamp default now(),status text default 'active',source_language text);
create table contribution_votes(contribution_id uuid,value int);
create table contribution_media(contribution_id uuid,member_id text,book_id uuid,kind text);
insert into books(slug) values ('work'),('other');
`);
const examples=JSON.parse(readFileSync(new URL("../app/lib/roundExamples.json",import.meta.url),"utf8"));
function checkExample(before,after){
 const {edition,threshold,places,nextThreshold}=before;
 assert.deepEqual({edition,threshold,places,nextThreshold,removed:before.excluded.length,remaining:after.remaining},examples[edition-2]);
 assert.equal(after.threshold,nextThreshold);
 assert.equal(before.selected.length,places);
}
for(const name of ["rank_book_comments","book_selection_progress","preview_round","record_round","book_comment_sections"]){
  await db.exec(readFileSync(new URL("../supabase/migrations/20261215_"+name+".sql",import.meta.url),"utf8"));
}
const review=async()=> (await db.query("select review_book_round('work') as data")).rows[0].data;
try{
 await db.exec(`
 create table discussion_threads(id int,contribution_id uuid);
 create table discussion_replies(thread_id int,score bigint,status text);
 insert into contributions(user_id,book_id,content,created_at)
 select 'reader',id,n::text,now()+n*interval '1 second' from books cross join generate_series(1,90) n where slug='work';
 insert into contribution_votes select id,case when content::int<=39 then 200 when content='40' then 10 when content='90' then -200 else 0 end from contributions;
 insert into discussion_threads select 1,id from contributions where content='40';
 insert into discussion_replies values(1,289,'active'),(1,500,'suspended');
 `);
 await db.exec(readFileSync(new URL("../supabase/migrations/20261219_qualified_selection.sql",import.meta.url),"utf8"));
 const before=await review();
 assert.equal(before.waiting,39);
 assert.equal(before.selected.length,0);
 await db.exec("insert into discussion_replies values(1,1,'active')");
 const ready=await review();
 assert.equal(ready.waiting,40);
 assert.equal(ready.selected.length,20);
 assert.deepEqual(ready.selected.map(x=>x.content),Array.from({length:20},(_,i)=>String(39-i)));
 assert.equal(ready.flagged,1);
 // Compare the reader's actual card query with the publication shortlist at the cutoff.
 const cards=async()=> (await db.query(`select * from book_comment_sections('work')
    order by score desc,created_at desc nulls last,id`)).rows;
 const ids=rows=>rows.map(row=>row.id);
 const initial=await cards();
 assert.equal(initial.length,90);
 assert.deepEqual(ids(initial.slice(0,20)),ids(ready.selected));
 assert.equal(initial[39].content,"40");
 await db.exec(`begin;
   update contributions set created_at='2026-01-01' where content in ('19','20');
   update contributions set created_at='2025-01-01' where content::int<19;
   update contributions set created_at='2026-02-01' where content::int between 21 and 39;
   update contributions set created_at=null where content='1';`);
 const tied=await review(),visible=await cards();
 const boundary=ids(visible.filter(row=>["19","20"].includes(row.content))).sort();
 assert.equal(tied.selected.length,20);
 assert.equal(tied.selected[19].id,boundary[0]);
 assert.deepEqual(ids(visible.slice(0,20)),ids(tied.selected));
 assert.equal(visible[38].content,"1");
 await db.query("select record_book_round('work',$1,'admin')",[tied.version]);
 await db.query("insert into contribution_votes values($1,900)",[boundary[0]]);
 const archived=editionShelf(null,await cards()).archive[0].list;
 assert.deepEqual(ids(archived),ids(tied.selected));
 assert.ok(archived.every(row=>Number(row.score)===200));
 await db.exec("rollback");
 const progress=async()=> (await db.query("select book_selection_progress('work') as p")).rows[0].p;
 await db.exec("begin; insert into discussion_threads select 2,id from contributions where content='41'; insert into discussion_replies values(2,400,'active')");
 const extra=await progress();
 assert.deepEqual([extra.waiting,extra.threshold,extra.remaining,extra.places],[41,40,0,20]);
 assert.deepEqual((await review()).selected,ready.selected);
 await db.exec("update discussion_replies set status='withdrawn' where thread_id=2 or score=1");
 const withdrawn=await progress();
 assert.deepEqual([withdrawn.waiting,withdrawn.remaining],[39,1]);
 assert.equal((await review()).selected.length,0);
 await db.exec("rollback");
 assert.equal(roundImpact(ready,-200).carried,20);
 await db.exec("update selection_policy set minimum_main=201,minimum_overall=301");
 assert.equal((await review()).waiting,0);
 await assert.rejects(db.query("select record_book_round('work',$1,'admin')",[ready.version]),{code:'P1201'});
 await db.exec("update selection_policy set minimum_main=200,minimum_overall=300");
 await db.query("select record_book_round('work',$1,'admin')",[(await review()).version]);
 const next=await review();
 assert.equal(next.threshold,60);
 assert.equal(next.waiting,20);
 console.log("PASS · qualified selection, tie order, stale review, moderation and carry");
}finally{await db.close()}
