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
const record=async r=>db.query("select record_book_round('work',$1,'admin')",[r.version]);
await db.exec(`
insert into contributions(user_id,book_id,content)
 select 'reader',id,n::text from books cross join generate_series(1,40) n where slug='work';
insert into contribution_votes select id,case when content::int<=20 then 800 when content='40' then -1100 else 0 end from contributions;
insert into contribution_votes select id,300 from contributions where content='40';
insert into contributions(user_id,book_id,content,type) select 'reader',id,'text','translation' from books;
insert into contributions(user_id,book_id,content,created_at)
 select 'reader',id,' 40 ',now()+interval '1 second' from books where slug='work';
insert into contribution_votes select id,-900 from contributions where content=' 40 ';
`);
let r=await review();
assert.equal(r.waiting,40);
assert.equal(r.selected.length,20);
assert.equal(r.cutoff,-800);
assert.equal(r.excluded.length,1);
assert.equal(r.excluded[0].score,-800);
assert.equal(r.flagged,r.excluded.length);
await db.exec(`begin;
 update contributions set status='suspended' where content=' 40 ';
 update contributions set type='video' where content='40';
 insert into contribution_media select id,user_id,book_id,type from contributions where content='40';`);
const mediaRound=await review();
assert.equal(mediaRound.excluded[0].type,"video");
assert.equal(mediaRound.excluded[0].score,-800);
assert.equal(mediaRound.potential[0].mediaVersion,mediaRound.excluded[0].mediaVersion);
assert.match(mediaRound.excluded[0].mediaVersion,/^[a-f0-9]{32}$/);
await db.exec("rollback");
assert.equal(roundImpact(r,-200).needed,41);
assert.equal(roundImpact(r,-801).needed,40);
assert.equal(roundImpact(r,-800).carried,19);
assert.equal(roundImpact(r,0),null);
await db.exec("begin; update selection_policy set removal_floor=-900,changed_at=clock_timestamp()");
const disabled=await review();
assert.equal(disabled.excluded.length,0);
assert.deepEqual(roundImpact(disabled,-800).excluded,r.excluded);
await assert.rejects(record(r),{code:"P1201"});
await db.exec("rollback");
await db.exec("begin; update selection_policy set removal_floor=-201,changed_at=clock_timestamp()");
await assert.rejects(record(r),{code:"P1201"});
await db.exec("rollback");
assert.equal((await db.query("select * from book_comment_sections('work')")).rows.length,40);
for(const score of [0,-10,199,200]){
 await db.exec("begin; update contribution_votes set value="+score+" where value=800");
 const sample=await review();
 assert.equal(sample.cutoff,score===200?-200:null);
 assert.equal(sample.excluded.length,score===200?1:0);
 assert.deepEqual(roundImpact(sample,-200).excluded,sample.excluded);
 await db.exec("rollback");
}
await db.exec("begin; update contribution_votes set value=40 where value=800");
const low=await review();
assert.equal(low.mean,40);
assert.equal(low.cutoff,null);
assert.equal(low.excluded.length,0);
await assert.rejects(record(r),{code:"P1201"});
await db.exec("rollback");
await record(r);
checkExample(r,await review());
assert.equal((await db.query("select * from book_comment_sections('work')")).rows.length,39);
r=await review();
assert.equal(r.edition,3);
assert.equal(r.threshold,60);
assert.equal(r.waiting,19);
assert.equal(r.remaining,41);
await db.exec(`
insert into contributions(user_id,book_id,content)
 select 'reader',id,n::text from books cross join generate_series(41,81) n where slug='work';
insert into contribution_votes select id,case when content='41' then 643 else 633 end
 from contributions where type='commentary' and content between '41' and '81' and length(content)=2;
`);
r=await review();
assert.equal(r.selected.length,30);
assert.equal(r.mean,700);
assert.equal(r.cutoff,-700);
await record(r);
checkExample(r,await review());
assert.equal((await review()).threshold,70);
const history=(await db.query("select edition,threshold,carried,cutoff::int,count(*)::int as total from book_selection_rounds join book_selection_entries using(book_id,edition) join books on books.id=book_id where slug='work' group by 1,2,3,4 order by edition desc")).rows;
assert.deepEqual(history,[{edition:3,threshold:60,carried:30,cutoff:-700,total:30},{edition:2,threshold:40,carried:20,cutoff:-800,total:20}]);
for(const edition of [4,5]){
 await db.exec(`insert into contributions(user_id,book_id,content,created_at)
 select 'reader',id,'round-${edition}-'||n,now()+n*interval '1 minute' from books
 cross join generate_series(1,40) n where slug='work';`);
 r=await review();
 assert.equal(r.selected.find(item=>item.score===0).content,'round-'+edition+'-40');
 await record(r);
 checkExample(r,await review());
}
assert.deepEqual((await db.query("select type from user_notifications where user_id='reader' and not is_read order by type")).rows.map(r=>r.type),
  [2,3,4,5].map(n=>"publication:work:"+n));
const issues=(await db.query("select edition,published_at from book_selection_rounds order by edition desc")).rows;
const shown=(await db.query("select id,edition,status,score from book_comment_sections('work') where edition is not null")).rows;
const progress=(await db.query("select book_selection_progress('work') as data")).rows[0].data;
const shelf=editionShelf({...progress,archive:issues},shown);
assert.equal(shelf.current,6);
assert.equal(shelf.progress.threshold,(await review()).threshold);
assert.equal(shelf.progress.remaining,(await review()).remaining);
assert.deepEqual(shelf.archive.map(item=>item.number),[2,3,4,5]);
assert.deepEqual(shelf.archive.slice(0,2).map(item=>item.list.length),[20,30]);
for(const issue of shelf.archive){
 const expected=(await db.query("select e.contribution_id from book_selection_entries e join contributions c on c.id=e.contribution_id where e.edition=$1 order by e.score desc,c.created_at desc nulls last,c.id",[issue.number])).rows;
 assert.deepEqual(issue.list.map(r=>r.id),expected.map(r=>r.contribution_id));
}
await db.close();
console.log("Selection history, thresholds, exclusions and stale review passed");
