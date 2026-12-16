// No connection strings. This test creates a disposable in-memory PostgreSQL database.
import {readFileSync,readdirSync} from "node:fs";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
import {searchClassics} from "../app/lib/classicSearch.mjs";
import {previewUpgrade} from "../scripts/previewUpgrade.mjs";
import {visibleContributions,authorAppeal} from "../app/lib/appealWindow.mjs";
const modulePath=process.argv.slice(2).find(arg=>!arg.startsWith("--"));
const {PGlite}=await import(modulePath?pathToFileURL(modulePath).href:"@electric-sql/pglite");
const db=new PGlite();
const dir=new URL("../supabase/migrations/",import.meta.url);
const order=["20261204_classic_library",...[
 "classic_book_ids","claim_book_seal","target_seal","active_book_seals","media_entry",
 "rank_book_comments","book_selection_progress","book_comment_sections","preview_round","record_round",
 "book_vote","guard_selection_vote","submit_book_comment","suggest_translation","discussion_reply",
 "publisher_review","appeal_resolution","submit_publisher","review_application"
].map(n=>"20261215_"+n)].map(n=>n+".sql");
assert.deepEqual([...order].sort(),readdirSync(dir).filter(n=>n.endsWith(".sql")).sort());
await db.exec(`
create role anon;create role authenticated;create role service_role bypassrls;
create schema storage;
create table storage.buckets(id text primary key,name text,public boolean);
create table profiles(id text primary key,username text,is_publisher boolean,role text,publisher_status text);
create table books(id uuid primary key default gen_random_uuid(),slug text unique,title text,author text);
create table user_books(id serial primary key,user_id text,book_id uuid,verified boolean,seal_code text,created_at timestamp default now());
create table seal_codes(id serial primary key,code text unique,book_id uuid,used_by text,is_used boolean,language_code text,product_number text,used_at timestamp);
create table contributions(id uuid primary key default gen_random_uuid(),book_id uuid,user_id text,content text,type text,status text default 'active',source_language text,created_at timestamp default now());
create table contribution_votes(contribution_id uuid,user_id text,value int check(value<>0),primary key(contribution_id,user_id));
create table discussion_threads(id uuid primary key default gen_random_uuid(),contribution_id uuid unique,started_by text);
create table discussion_replies(id uuid primary key default gen_random_uuid(),thread_id uuid,user_id text,content text);
create table reports(id uuid primary key,contribution_id uuid,reply_id uuid,admin_decision text,admin_decided_at timestamptz,admin_decided_by text,publisher_votes jsonb);
create table appeals(id uuid primary key,report_id uuid,contribution_id uuid,user_id text,status text,admin_decision text,admin_decided_at timestamptz,admin_decided_by text);
create table publisher_applications(id uuid primary key default gen_random_uuid(),user_id text,status text,full_name text,email text,phone text,experience text,reason text,admin_decision text,admin_decided_by text,admin_decided_at timestamptz,created_at timestamptz default now());
create table user_notifications(user_id text,title text,message text,type text,is_read boolean);
create table platform_settings(key text primary key,value text);
grant select,insert,update on all tables in schema public to service_role;
grant usage on all sequences in schema public to service_role;
`);
const upgrade=process.argv.includes("--upgrade");
for(const file of order){
 let sql=readFileSync(new URL(file,dir),"utf8");
 if(upgrade){
   if(/_(target_seal|active_book_seals|media_entry|publisher_review|appeal_resolution|submit_publisher|review_application)\.sql$/.test(file))continue;
   if(/_(book_selection_progress|preview_round|book_vote|discussion_reply)\.sql$/.test(file))
     sql=sql.slice(0,sql.indexOf("create function public."));
   if(/_(rank_book_comments|book_comment_sections|submit_book_comment|suggest_translation)\.sql$/.test(file))continue;
   if(file.endsWith("_record_round.sql"))sql=sql.slice(0,sql.indexOf("create function public."))+
    "create function public.record_book_round(p_slug text,p_version text,p_admin text) returns integer language sql as $$select 0$$;";
 }
 try{await db.exec("begin;\n"+sql+"\ncommit;")}
 catch(e){console.error(file,e.message);process.exit(1)}
}
if(upgrade){
 await db.exec(`
  insert into profiles(id) values('existing');
  insert into user_books(user_id,book_id,verified,seal_code) select 'existing',id,true,'first' from books where slug='platon-devlet';
  insert into seal_codes(code,book_id,used_by,is_used,product_number,language_code)
   select 'first',id,'existing',true,'1497-grc','grc' from books where slug='platon-devlet';
  insert into seal_codes(code,book_id,product_number,language_code)
   select 'second',id,'1497-en','en' from books where slug='platon-devlet';
  insert into book_selection_rounds(book_id,edition,threshold,carried) select id,2,40,20 from books where slug='platon-devlet';
  update selection_policy set removal_floor=-300;
 `);
 const plan=previewUpgrade();
 await db.exec(plan);
 await assert.rejects(db.exec(plan),/Unexpected database baseline/);
 await db.exec("rollback");
}
const catalog=JSON.parse(readFileSync(new URL("../app/lib/klasikler.json",import.meta.url)));
await db.exec("set role service_role");
const editions=(await db.query("select * from classic_editions order by language")).rows;
assert.equal(editions.length,22);
assert.ok(editions.every(e=>e.book_id));
const search=options=>searchClassics(catalog,editions,options);
assert.equal(search().visible.length,4);
assert.equal(search({filter:"all"}).visible.length,20);
assert.equal(search({filter:"all",query:"platon devlet"}).visible[0].current.id,"1497-grc");
assert.equal(search({filter:"en",query:"platon devlet"}).visible[0].current.id,"1497-en");
const found=search({query:"Sokratesin Savunmasi"});
assert.equal(found.hidden,1);
assert.equal(found.visible.length,0);
assert.ok(found.suggestions.includes("Sokrates’in Savunması"));
const ed=search({query:"Sokratesin Savunmasi",filter:"all"}).visible[0].current;
assert.equal(ed.id,"1656-en");
const one=async(sql,params=[])=>(await db.query(sql,params)).rows[0].v;
if(upgrade){
 assert.equal(await one("select removal_floor v from selection_policy"),-300);
 assert.equal((await one("select book_selection_progress('platon-devlet') v")).threshold,60);
 assert.equal(await one("select claim_target_seal('existing','second','platon-devlet') v"),'claimed');
 assert.deepEqual((await db.query("select product_number from active_book_seals where user_id='existing' order by product_number")).rows.map(r=>r.product_number),["1497-en","1497-grc"]);
 const testId=await one("select submit_book_comment('existing','platon-devlet','Test') v");
 assert.equal((await one("select book_vote('existing',$1) v",[testId])).factor,4);
}
assert.equal(await one("select add_classic_edition('reader',$1) v",[ed.id]),"owned");
await db.exec(`
 insert into classic_editions(id,work_id,language,is_original,price_kurus,source_kind,source_ref,book_id)
 select '1497-tr','1497','tr',false,12000,'private','example.epub',book_id from classic_editions where id='1497-grc';
`);
for(let i=0;i<2;i++)assert.equal(await one("select add_classic_edition('reader','1497-tr') v"),"pending");
assert.equal(await one("select count(*)::int v from classic_library where member_id='reader' and status='pending' and receipt is null"),1);
assert.equal(await one("select count(*)::int v from active_book_seals where user_id='reader'"),0);
await db.query("insert into seal_codes(code,book_id,product_number,language_code) values('test',$1,$2,$3)",[ed.book_id,ed.id,ed.language]);
assert.equal(await one("select claim_target_seal('reader','test','platon-devlet') v"),"mismatch");
const slug=await one("select slug v from books where id=$1",[ed.book_id]);
assert.equal(await one("select claim_target_seal('reader','test',$1) v",[slug]),"claimed");
const id=await one("select submit_book_comment('reader',$1,'Örnek') v",[slug]);
assert.equal(await one("select id v from book_comment_sections($1)",[slug]),id);
assert.equal((await one("select book_vote('reader',$1) v",[id])).factor,4);
await db.exec("insert into profiles(id) values('writer')");
const peer=await one("select gen_random_uuid() v");
await db.query("insert into contributions(id,user_id,book_id,type,content) values($1,'writer',$2,'commentary','İkinci yorum')",[peer,ed.book_id]);
assert.equal((await one("select book_vote('reader',$1,70,book_vote('reader',$1)) v",[peer])).score,280);
assert.ok(await one("select join_book_discussion('reader',$1,null,'Yanıt',gen_random_uuid()) v",[peer]));
const propose=edition=>one("select suggest_translation('reader',$1,$2,'Source','1','Türkçe','Öneri') v",[slug,edition]);
for(const wrong of ["1497-grc","missing",null])await assert.rejects(propose(wrong),{code:"P1003"});
const suggestion=await propose(ed.id);
assert.ok(suggestion);
assert.equal(await propose(ed.id),suggestion);
await assert.rejects(one("select book_vote('reader',$1) v",[suggestion]),{code:"P1101"});
const media=(member,kind,digest,edition=ed.id)=>one(
 "select register_media_entry($1,$2,gen_random_uuid(),$3,$4,'Aynı açıklama') v",
 [member,edition,digest.repeat(64),kind]);
await assert.rejects(media("reader","video","a","1497-grc"),{code:"P1001"});
await assert.rejects(media("writer","audio","b"),{code:"P1001"});
const video=await media("reader","video","a");
assert.equal(await media("reader","video","a"),video);
await assert.rejects(media("reader","audio","b"),{code:"P1002"});
await db.query("insert into seal_codes(code,book_id) values('test2',$1)",[ed.book_id]);
assert.equal(await one("select claim_target_seal('writer','test2',$1) v",[slug]),"claimed");
const audio=await media("writer","audio","b");
const image=await media("writer","image","c");
assert.equal(await one("select has_table_privilege('authenticated','contribution_media','select') v"),false);
for(const [who,target] of [["writer",video],["reader",audio],["reader",image]]){
 assert.equal((await one("select book_vote($1,$2,10,book_vote($1,$2)) v",[who,target])).score,40);
}
await db.query("insert into contributions(user_id,book_id,type,content) select 'writer',$1,'commentary',n::text from generate_series(1,35) n",[ed.book_id]);
const round=await one("select review_book_round($1) v",[slug]);
assert.equal(round.waiting,40);
assert.equal(round.selected[0].id,peer);
for(const target of [video,audio,image])assert.ok(round.selected.some(r=>r.id===target));
assert.equal(await one("select record_book_round($1,$2,'admin') v",[slug,round.version]),2);
assert.equal(await one("select edition v from book_comment_sections($1) where id=$2",[slug,peer]),2);
assert.equal(await one("select count(*)::int v from book_comment_sections($1) where edition=2 and type in ('video','image','audio')",[slug]),3);
assert.equal((await one("select book_selection_progress($1) v",[slug])).waiting,20);
await db.exec("insert into profiles(id) values('pub1'),('pub2')");
assert.equal(await one("select kevser_change_agreement('','Test') v"),true);
for(const member of ["pub1","pub2"]){
 assert.equal(await one("select kevser_submit_publisher($1,$2,$3,'audio/wav') v",
   [member,JSON.stringify({agreement:"Test",fullName:member}),Buffer.alloc(32).toString("base64")]),"submitted");
 assert.equal(await one("select kevser_review_application(id,'admin','approve','') v from publisher_applications where user_id=$1",[member]),"approved");
}
const report=await one("insert into reports(id,contribution_id) values(gen_random_uuid(),$1) returning id v",[peer]);
const review=publisher=>one("select review_contribution_report($1,$2,'approve') v",[publisher,report]);
assert.equal(await review("pub1"),"pending");
await assert.rejects(review("pub1"),{code:"P1303"});
assert.equal(await review("pub2"),"suspended");
const sections=async()=> (await db.query("select * from book_comment_sections($1) where id=$2",[slug,peer])).rows;
const held=await sections();
assert.equal(visibleContributions(held,"reader").length,0);
assert.equal(visibleContributions(held,"writer")[0].edition,2);
const reports=(await db.query("select * from reports where id=$1",[report])).rows;
assert.equal(authorAppeal(reports,"writer",Date.now()+1000).state,"open");
await db.query("insert into appeals(id,report_id,contribution_id,user_id,status) values($1,$1,$2,'writer','pending')",[report,peer]);
assert.equal(await one("select resolve_contribution_appeal('admin',$1,'accept') v",[report]),"accepted");
assert.equal(visibleContributions(await sections(),"reader")[0].edition,2);
const decisions=(await db.query("select * from user_notifications where type='moderation'")).rows;
assert.equal(decisions.length,2);
assert.ok(decisions.every(row=>row.user_id==="writer"&&!row.is_read));
const replyId=await one("select id v from discussion_replies where user_id='reader'");
const complaint=await one("insert into reports(id,reply_id) values(gen_random_uuid(),$1) returning id v",[replyId]);
const replyVote=who=>one("select review_contribution_report($1,$2,'approve') v",[who,complaint]);
assert.equal(await replyVote("pub1"),"pending");
await assert.rejects(replyVote("pub1"),{code:"P1303"});
assert.equal(await replyVote("pub2"),"suspended");
const replyStatus=()=>one("select status v from discussion_replies where id=$1",[replyId]);
assert.equal(await replyStatus(),"suspended");
assert.equal((await sections())[0].status,"active");
await db.query("insert into appeals(id,report_id,reply_id,user_id,status) values($1,$1,$2,'writer','pending')",[complaint,replyId]);
const resolveReply=()=>one("select resolve_contribution_appeal('admin',$1,'accept') v",[complaint]);
await assert.rejects(resolveReply(),{code:"P1311"});
await db.query("update appeals set user_id='reader' where id=$1",[complaint]);
assert.equal(await resolveReply(),"accepted");
assert.equal(await replyStatus(),"active");
assert.equal(await one("select count(*)::int v from user_notifications where type='moderation' and user_id='reader'"),2);
assert.equal((await one("select book_selection_progress($1) v",[slug])).waiting,20);
await db.close();
console.log((upgrade?"Incremental upgrade":order.length+" migrations")+"; 20 works, 22 editions, search, library, seal, comment and vote OK");
