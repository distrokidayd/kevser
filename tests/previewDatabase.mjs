import {publicSuhufPage,sharedTarget} from "../app/lib/suhufPosts.mjs";
import {roomDraftKey,updateRoomDraft} from "../app/lib/roomHistory.mjs";
import {roomFeed,roomPerson,roomScoreWarning} from "../app/lib/roomPrivacy.mjs";
// No connection strings. This test creates a disposable in-memory PostgreSQL database.
import {readFileSync,readdirSync} from "node:fs";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
import {canConfirmRound} from "../app/lib/roundImpact.mjs";
import {selectionImpact,matchesArchivedSelection} from "../scripts/studioExample.mjs";
import {searchClassics} from "../app/lib/classicSearch.mjs";
import {previewUpgrade} from "../scripts/previewUpgrade.mjs";
import {visibleContributions,authorAppeal} from "../app/lib/appealWindow.mjs";
const modulePath=process.argv.slice(2).find(arg=>!arg.startsWith("--"));
const {PGlite}=await import(modulePath?pathToFileURL(modulePath).href:"@electric-sql/pglite");
const db=new PGlite();
const dir=new URL("../supabase/migrations/",import.meta.url);
import {baseline,order,freshPreview,readerUpdates} from "../scripts/previewFresh.mjs";
assert.deepEqual([...order].sort(),readdirSync(dir).filter(n=>n.endsWith(".sql")).sort());
await db.exec(`
create role anon;create role authenticated;create role service_role bypassrls;
create schema storage;
create table storage.buckets(id text primary key,name text,public boolean);
`);
const upgrade=process.argv.includes("--upgrade");
if(!upgrade){
 const plan=freshPreview();
 try{await db.exec(plan)}catch(e){console.error(e.message,e.position);process.exit(1)}
 await assert.rejects(db.exec(plan),/empty public schema/);
 await db.exec("rollback");
}else await db.exec("begin;"+baseline+"commit;");
if(upgrade)for(const file of order){
 if(readerUpdates.includes(file))continue;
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
await db.exec(`begin;set local role service_role;
do $$ declare a text:='test-'||gen_random_uuid();b text:='test-'||gen_random_uuid();begin
insert into profiles(id) values(a),(b);
if reader_relationship(a,'member',b,'request')->>'relation' is distinct from 'sent' then raise exception 'request';end if;
if reader_relationship(a,'member',b,'accept')->>'relation' is distinct from 'sent' then raise exception 'self accept';end if;
if reader_relationship(b,'member',a,'decline')->>'relation' is distinct from 'none' then raise exception 'decline';end if;
perform reader_relationship(a,'member',b,'request');
if reader_relationship(b,'member',a,'accept')->>'relation' is distinct from 'friend' then raise exception 'accept';end if;
if reader_relationship(a,'member',b,'follow')->>'following' is distinct from 'true' then raise exception 'follow';end if;
if reader_relationship(a,'member',b,'unfollow')->>'relation' is distinct from 'friend' then raise exception 'friend lost';end if;
if exists(select 1 from reader_follows where member_id=a) then raise exception 'unfollow';end if;
end $$;select 'pass' as result;rollback;`);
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
assert.equal(await one("select has_table_privilege('authenticated','user_notifications','select') v"),false);
await db.exec(`
 insert into profiles(id,email,username) values('reader','reader@example.invalid','okur');
 insert into profiles(id,email,username) values('other','other@example.invalid','okur');
 update profiles set native_language='tr',site_language='tr',known_languages='["en"]' where id='reader';
 insert into user_notifications(user_id,title,message,type) values('reader','Kitaplık','Deneme','test');
`);
const notice=await one("select id v from user_notifications where user_id='reader' and not is_read order by created_at desc limit 1");
assert.equal(await one("select known_languages v from profiles where id='other'").then(l=>l.length),0);
assert.ok(notice);
for(const member of ['other','reader']){
 const result=await db.query("update user_notifications set is_read=true where id=$1 and user_id=$2 returning id",[notice,member]);
 assert.equal(result.rows.length,member==='reader'?1:0);
}
if(upgrade){
 assert.equal(await one("select removal_floor v from selection_policy"),-300);
 assert.equal((await one("select book_selection_progress('platon-devlet') v")).threshold,60);
 assert.equal(await one("select claim_target_seal('existing','second','platon-devlet') v"),'claimed');
 assert.deepEqual((await db.query("select product_number from active_book_seals where user_id='existing' order by product_number")).rows.map(r=>r.product_number),["1497-en","1497-grc"]);
 const testId=await one("select submit_book_comment('existing','platon-devlet','Test','Latina') v");
 assert.equal(await one("select source_language v from contributions where id=$1",[testId]),"Latina");
 assert.equal((await one("select book_vote('existing',$1) v",[testId])).factor,4);
}
assert.equal(await one("select add_classic_edition('reader',$1) v",[ed.id]),"owned");
assert.equal(await one("select known_languages->>0 v from profiles where id='reader' and username='okur' and native_language='tr'"),'en');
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
await db.exec("reset role");
assert.equal(await one("select public v from storage.buckets where id='kevser-contributions'"),false);
await db.exec("set role service_role");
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
const initial=await one("select book_selection_progress($1) v",[slug]);
assert.equal(initial.minimumMain,200);
assert.equal(initial.minimumOverall,300);
assert.equal(initial.waiting,1);
const response=await one("select id v from discussion_replies where user_id='reader'");
const continuation=(who,root=response,key=null)=>one("select continue_reply($1,$2,$3,'Devam',coalesce($4::uuid,gen_random_uuid())) v",[who,peer,root,key]);
const key=await one("select gen_random_uuid() v");
const topic=await continuation("reader",response,key);
assert.equal(await continuation("reader",response,key),topic);
assert.equal(await continuation("writer"),topic);
await assert.rejects(continuation("other"),{code:"P1003"});
assert.equal(await one("select join_book_discussion('other',$1,null,'Başka yanıt',gen_random_uuid()) v",[peer]),topic);
const child=await one("select id v from discussion_replies where request_id=$1",[key]);
await assert.rejects(continuation("reader",child),{code:"P1001"});
assert.equal(await one("select count(*)::int v from discussion_replies where root_reply_id=$1",[response]),2);
await assert.rejects(one("select reply_vote('reader',$1,20,reply_vote('reader',$1)) v",[response]),{code:"P1103"});
assert.equal((await one("select reply_vote('writer',$1,20,reply_vote('writer',$1)) v",[child])).score,20);
assert.equal(await one("select has_table_privilege('authenticated','written_sections','select') v"),false);
const qualifies=()=>one("select exists(select 1 from qualified_entries($1) where id=$2) v",[slug,peer]);
const linkedTotals=async()=> (await db.query("select reply_count::int,reply_delta::int from linked_reply_totals where contribution_id=$1",[peer])).rows[0];
assert.deepEqual(await linkedTotals(),{reply_count:2,reply_delta:20});
assert.equal(await one("select has_table_privilege('authenticated','linked_reply_totals','select') v"),false);
await db.exec("begin; update selection_policy set minimum_main=301,minimum_overall=300");
assert.equal(await qualifies(),true);
await db.query("update discussion_replies set status='suspended' where id=$1",[response]);
assert.equal(await qualifies(),false);
assert.deepEqual(await linkedTotals(),{reply_count:1,reply_delta:0});
await db.query("update discussion_replies set status='withdrawn' where id=$1",[response]);
assert.deepEqual(await linkedTotals(),{reply_count:2,reply_delta:20});
assert.equal(await qualifies(),true);
await db.exec("rollback");
await db.exec("update selection_policy set minimum_main=301");
assert.equal((await one("select book_selection_progress($1) v",[slug])).waiting,1);
await db.exec("update selection_policy set minimum_overall=301");
assert.equal((await one("select book_selection_progress($1) v",[slug])).waiting,0);
// Test all 40 legacy entries under a deliberately permissive local policy.
await db.exec("update selection_policy set minimum_main=0,minimum_overall=300");
const nominate=(member,list)=>one("select nominate_series($1,$2,$3::jsonb) v",[member,response,JSON.stringify(list)]);
const choices=async()=> (await db.query("select id,author_revision revision,author_nomination selected from discussion_replies where id=$1 or root_reply_id=$1",[response])).rows;
const notices=()=>one("select count(*)::int v from user_notifications where type like 'reply-nomination:%'");
const original=await choices();
const all=original.map(x=>({...x,selected:true}));
await assert.rejects(nominate("reader",all),{code:"P1001"});
await assert.rejects(nominate("writer",all.slice(1)),{code:"P1002"});
assert.equal(await nominate("writer",all),3);
assert.equal(await notices(),1);
await assert.rejects(nominate("writer",all),{code:"P1002"});
assert.equal(await nominate("writer",await choices()),0);
assert.equal(await notices(),1);
await db.query("update discussion_replies set reply_title='Gül',reply_summary='Kısa not',reply_language='tr',media_kind='audio',media_object=gen_random_uuid(),media_digest=repeat('a',64) where id=$1",[child]);
// Exercise the default policy on the full schema, independently of the legacy round below.
await db.exec("begin");
try{
 await db.exec(`update selection_policy set minimum_main=200,minimum_overall=300;
   insert into profiles(id) select 'fixture-'||n from generate_series(1,81) n;`);
 await db.query(`insert into contributions(user_id,book_id,type,content)
   select 'writer',$1,'commentary','extra-'||n from generate_series(1,50) n`,[ed.book_id]);
 await db.query(`insert into contribution_votes(contribution_id,user_id,value)
   select c.id,'fixture-'||(2*n+k),100 from generate_series(1,38) n cross join generate_series(0,1) k
   cross join contributions c where c.book_id=$1 and c.content=case when n<=35 then n::text else 'extra-'||(n-35) end`,[ed.book_id]);
 const progress=()=>one("select book_selection_progress($1) v",[slug]);
 assert.equal(await one("select count(*)::int v from book_comment_sections($1) where edition is null",[slug]),90);
 assert.equal((await progress()).waiting,39);
 assert.equal((await one("select book_vote('fixture-1',$1,10,book_vote('fixture-1',$1)) v",[id])).score,10);
 await one("select join_book_discussion('writer',$1,null,'Düşük asıl puan',gen_random_uuid()) v",[id]);
 const reply=await one("select r.id v from discussion_replies r join discussion_threads t on t.id=r.thread_id where t.contribution_id=$1",[id]);
 for(const n of [78,79,80,81]){
   const voter="fixture-"+n;
   if(n===80){
     await one("select reply_vote($1,$2,89,reply_vote($1,$2)) v",[voter,reply]);
     assert.equal((await progress()).waiting,39);
     await one("select reply_vote($1,$2,90,reply_vote($1,$2)) v",[voter,reply]);
     assert.equal((await progress()).waiting,40);
   }
   const ballot=await one("select reply_vote($1,$2,$3,reply_vote($1,$2)) v",[voter,reply,n===81?90:100]);
   assert.equal(ballot.score,n===81?90:100);
 }
 assert.equal(await one("select reply_delta::int v from linked_reply_totals where contribution_id=$1",[id]),390);
 const ready=await one("select review_book_round($1) v",[slug]);
 assert.equal(ready.waiting,40);
 assert.equal(ready.selected.length,20);
 assert.equal(ready.selected[0].id,peer);
 assert.equal(ready.selected.some(row=>row.id===id),false);
 assert.equal(await one("select record_book_round($1,$2,'admin') v",[slug,ready.version]),2);
 assert.equal(await one("select count(*)::int v from book_comment_sections($1) where edition=2",[slug]),20);
 assert.equal(await one("select score::int v from book_comment_sections($1) where edition=2 and id=$2",[slug,peer]),280);
 const archived=(await db.query(`select e.contribution_id,e.score::int score,s.review_version,s.replies
   from book_selection_entries e left join selection_sources s using(contribution_id)
   where e.book_id=$1 and e.edition=2`,[ed.book_id])).rows;
 assert.equal(matchesArchivedSelection(ready,archived),true);
 assert.equal(await one("select jsonb_array_length(replies) v from selection_sources where contribution_id=$1",[peer]),3);
 assert.equal(await one("select count(*)::int v from selection_sources where contribution_id=$1",[id]),0);
 assert.equal(await one("select exists(select 1 from qualified_entries($1) where id=$2) v",[slug,id]),true);
 assert.equal((await progress()).waiting,20);
}finally{await db.exec("rollback")}
const full=await one("select review_book_round($1) v",[slug]);
assert.equal(full.selected[0].recommendedReplies.length,3);
await db.exec("begin");
try{
 await nominate("writer",(await choices()).map(r=>({...r,selected:r.id===child})));
 const standalone=await one("select review_book_round($1) v",[slug]);
 const only=standalone.selected.find(r=>r.id===peer).recommendedReplies;
 assert.deepEqual(only.map(r=>[r.id,r.root]),[[child,response]]);
 assert.notEqual(standalone.version,full.version);
 assert.equal(await one("select record_book_round($1,$2,'admin') v",[slug,standalone.version]),2);
 const saved=()=>one("select replies v from selection_sources where contribution_id=$1",[peer]);
 assert.deepEqual(await saved(),[{id:child,root:response}]);
 await db.exec("reset role");
 await db.query("update discussion_replies set status='withdrawn',author_nomination=false where id=$1",[response]);
 await db.exec("set role service_role");
 assert.deepEqual(await saved(),[{id:child,root:response}]);
 const affected=id=>one("select count(*)::int v from selection_sources where review_version=$1 and (replies @> jsonb_build_array(jsonb_build_object('root',$2::uuid)) or replies @> jsonb_build_array(jsonb_build_object('id',$2::uuid)))",[standalone.version,id]);
 assert.equal(await affected(response),1);
 assert.equal(await affected(child),1);
 assert.equal(await affected(peer),0);
 const scope={publisherId:"fixture",workId:ed.book_id,translationId:"fixture-tr"};
 const rows=(await db.query("select e.contribution_id,e.score::int score,s.review_version,s.replies from book_selection_entries e left join selection_sources s using(contribution_id) where e.book_id=$1 and e.edition=2",[ed.book_id])).rows;
 assert.equal(matchesArchivedSelection(standalone,rows),true);
 assert.equal(matchesArchivedSelection(full,rows),false);
 const job={...scope,eventId:"sample",reviewVersion:standalone.version,expectedCount:standalone.selected.length,rows};
 assert.deepEqual(selectionImpact(scope,[job],response,"permission.revoked"),
   {reviewRequired:[],notice:{type:"permission.revoked",affectedSelectionIds:["sample"]}});
 for(const role of ["anon","authenticated","service_role"]){
   for(const action of ["SELECT","INSERT","UPDATE","DELETE","TRUNCATE"]){
     const allowed=role==="service_role"&&["SELECT","INSERT"].includes(action);
     assert.equal(await one("select has_table_privilege($1,'selection_sources',$2) v",[role,action]),allowed);
   }
 }
}finally{await db.exec("rollback")}
for(const status of ["withdrawn","suspended"]){
 for(const target of [child,response]){
   await db.exec("begin;reset role");
   try{
     await db.query("update discussion_replies set status=$1 where id=$2",[status,target]);
     const changed=await one("select review_book_round($1) v",[slug]);
     assert.notEqual(changed.version,full.version);
     const ids=changed.selected.find(r=>r.id===peer).recommendedReplies.map(r=>r.id);
     assert.deepEqual(ids,target===response?[]:full.selected[0].recommendedReplies.filter(r=>r.id!==child).map(r=>r.id));
     await assert.rejects(one("select record_book_round($1,$2,'admin') v",[slug,full.version]),{code:"P1201"});
   }finally{await db.exec("rollback")}
 }
}
{
const picks=full.selected[0].recommendedReplies;
assert.equal(picks[0].id,response);
const clip=picks.find(r=>r.id===child);
assert.deepEqual([clip.title,clip.summary,clip.language,clip.media],["Gül","Kısa not","tr","audio"]);
assert.ok(!("media_object" in clip)&&!("media_digest" in clip));
await db.query("update discussion_replies set reply_title=null,reply_summary=null,reply_language=null,media_kind=null,media_object=null,media_digest=null where id=$1",[child]);
assert.notEqual((await one("select review_book_round($1) v",[slug])).version,full.version);
}
assert.equal(await nominate("writer",(await choices()).map(x=>({...x,selected:x.id===response}))),2);
assert.equal(await notices(),2);
await assert.rejects(one("select record_book_round($1,$2,'admin') v",[slug,full.version]),{code:"P1201"});
const round=await one("select review_book_round($1) v",[slug]);
assert.equal(round.waiting,40);
const roundPolicy=await one("select to_jsonb(p) v from selection_policy p where singleton");
assert.equal(canConfirmRound({selected:slug,readOnly:false,round,policy:roundPolicy},slug),true);
assert.equal(canConfirmRound({selected:slug,readOnly:false,round},"other-book"),false);
assert.deepEqual(round.selected[0].recommendedReplies.map(r=>r.id),[response]);
assert.equal(round.selected[0].id,peer);
for(const [target,type] of [[video,"video"],[audio,"audio"],[image,"image"]]){
 const candidate=round.selected.find(r=>r.id===target);
 assert.equal(candidate.type,type);
 assert.match(candidate.mediaVersion,/^[a-f0-9]{32}$/);
 assert.equal("object_id" in candidate,false);
}
await db.exec("begin;reset role");
await db.query("update contribution_media set description='Yeni döküm' where contribution_id=$1",[video]);
await db.exec("set role service_role");
const revised=await one("select review_book_round($1) v",[slug]);
assert.notEqual(revised.version,round.version);
await assert.rejects(one("select record_book_round($1,$2,'admin') v",[slug,round.version]),{code:"P1201"});
await db.exec("rollback");
assert.equal(await one("select record_book_round($1,$2,'admin') v",[slug,round.version]),2);
assert.equal(await one("select count(*)::int v from selection_sources where review_version=$1",[round.version]),20);
assert.deepEqual(await one("select replies v from selection_sources where contribution_id=$1",[peer]),[{id:response,root:null}]);
assert.deepEqual(await one("select replies v from selection_sources where contribution_id=$1",[video]),[]);
const publications=(await db.query("select user_id,message from user_notifications where type=$1 and not is_read order by user_id",["publication:"+slug+":2"])).rows;
assert.deepEqual(publications.map(p=>p.user_id),["reader","writer"]);
for(const p of publications){
 const count=await one("select count(*)::int v from book_selection_entries e join contributions c on c.id=e.contribution_id where e.book_id=$1 and c.user_id=$2",[ed.book_id,p.user_id]);
 assert.ok(p.message.includes("2. baskısında "+count+" katkınız"));
}
assert.equal(await one("select edition v from book_comment_sections($1) where id=$2",[slug,peer]),2);
assert.equal(await one("select count(*)::int v from book_comment_sections($1) where edition=2 and type in ('video','image','audio')",[slug]),3);
assert.equal((await one("select book_selection_progress($1) v",[slug])).waiting,20);
await db.exec("insert into profiles(id) values('pub1'),('pub2')");
assert.equal(await one("select kevser_change_agreement('','Test') v"),true);
assert.equal(await one("select kevser_change_agreement('','Duplicate') v"),false);
assert.equal(await one("select kevser_change_agreement('Test','Revised') v"),true);
assert.equal(await one("select kevser_change_agreement('Test','Stale') v"),false);
assert.equal(await one("select value v from platform_settings where key='publisher_agreement'"),"Revised");
assert.equal(await one("select kevser_change_agreement('Revised','Test') v"),true);
for(const member of ["pub1","pub2"]){
 assert.equal(await one("select kevser_submit_publisher($1,$2,$3,'audio/wav') v",
   [member,JSON.stringify({agreement:"Test",fullName:member}),Buffer.alloc(32).toString("base64")]),"submitted");
 assert.equal(await one("select kevser_review_application(id,'admin','approve','') v from publisher_applications where user_id=$1",[member]),"approved");
}
const report=await one("insert into reports(id,contribution_id) values(gen_random_uuid(),$1) returning id v",[peer]);
await assert.rejects(db.query("insert into reports(id,contribution_id) values($1,$2)",[report,peer]),{code:"23505"});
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
await assert.rejects(nominate("writer",await choices()),{code:"P1001"});
const replyId=response;
await assert.rejects(continuation("writer"),{code:"P1001"});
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
const withdraw=(actor,main,reply=null,yes=true)=>one("select withdraw_reader_item($1,$2,$3,$4) v",[actor,main,reply,yes]);
await assert.rejects(withdraw("writer",peer),{code:"P1001"});
const removable=await one("insert into contributions(user_id,book_id,type,content) values('writer',$1,'commentary','Silme denemesi') returning id v",[ed.book_id]);
const token=await one("select gen_random_uuid() v");
const write=(title,summary="Özet",request=token)=>one("select write_reader_reply('reader',$1,null,'Bir',$2,$3,$4,'tr') v",[removable,request,title,summary]);
const mediaToken=await one("select gen_random_uuid() v");
const attach=(digest="a")=>one("select attach_reader_media('reader',$1,null,$2,'Ses','','tr','audio',gen_random_uuid(),repeat($3,64)) v",[removable,mediaToken,digest]);
assert.equal((await attach()).duplicate,false);
assert.equal((await attach()).duplicate,true);
await assert.rejects(attach("b"),{code:"22023"});
const clip=await one("select id v from discussion_replies where request_id=$1",[mediaToken]);
const accessible=()=>one("select count(*)::int v from active_reply_media($1)",[clip]);
assert.equal(await accessible(),1);
await withdraw("reader",removable,clip);
assert.equal(await accessible(),0);
const discussion=await write("Başlık");
assert.equal(await write("Başlık"),discussion);
await assert.rejects(write("Değişti"),{code:"22023"});
await assert.rejects(write("a".repeat(61),"",await one("select gen_random_uuid() v")),{code:"23514"});
assert.equal(await one("select count(*)::int v from discussion_replies where thread_id=$1 and status='active'",[discussion]),1);
assert.equal(await one("select reply_title||reply_summary||reply_language v from discussion_replies where thread_id=$1 and status='active'",[discussion]),"BaşlıkÖzettr");
const first=await one("select id v from discussion_replies where thread_id=$1 and status='active'",[discussion]);
await one("select continue_reply('writer',$1,$2,'İki',gen_random_uuid()) v",[removable,first]);
await assert.rejects(withdraw("writer",removable,first),{code:"P1001"});
await assert.rejects(withdraw("reader",removable),{code:"P1001"});
await assert.rejects(withdraw("reader",removable,response),{code:"P1001"});
await assert.rejects(withdraw("writer",removable,null,false),{code:"22023"});
assert.equal(await withdraw("reader",removable,first),true);
const activeCount=()=>one("select count(*)::int v from discussion_replies where thread_id=$1 and status='active'",[discussion]);
assert.equal(await activeCount(),1);
for(const content of ["a","b"])await one("select join_book_discussion('other',$1,null,$2,gen_random_uuid()) v",[removable,content]);
assert.equal(await withdraw("writer",removable),true);
await assert.rejects(withdraw("writer",removable),{code:"P1001"});
assert.equal(await activeCount(),0);
assert.equal(await one("select count(*)::int v from book_comment_sections($1) where id=$2",[slug,removable]),0);
assert.deepEqual((await db.query("select user_id from user_notifications where type=$1",["withdrawn:"+removable])).rows,[{user_id:"other"}]);
await db.exec("insert into profiles(id,username) values('speaker','example_name'),('listener','listener_name')");
const scored=await one("insert into contributions(book_id,user_id,type,content) values($1,'speaker','commentary','test') returning id v",[ed.book_id]);
await db.query("insert into contribution_votes(contribution_id,user_id,value) values($1,'writer',399)",[scored]);
const event=()=>one("select post_to_room('speaker',$1,'event','Buluşma',null,'Söyleşi') v",[slug]);
await assert.rejects(event(),{code:"P1402"});
const seriesId=await one("select join_book_discussion('speaker',$1,null,'Yanıt',gen_random_uuid()) v",[scored]);
await db.query("update discussion_replies set score=1 where thread_id=$1",[seriesId]);
assert.equal(Number(await one("select reader_profile_score('speaker') v")),400);
const meetup=await event();
await one("select post_to_room('listener',$1,'answer','Katılıyorum',$2) v",[slug,meetup]);
await assert.rejects(one("select post_to_room('listener','platon-devlet','answer','Yanlış kitap',$1) v",[meetup]),{code:"P1403"});
const feed=who=>one("select room_feed($1,$2,'event') v",[who,slug]);
const guest=await feed(null);
assert.equal(guest.items[0].member,null);
assert.equal(guest.items[0].name,"***");
assert.equal(guest.items[0].replies,1);
assert.equal((await feed("listener")).items[0].name,"example_name");
const cover=await one("select gen_random_uuid() v");
const illustrated=who=>one("select create_room_event($1,$2,'okuma','kitap',null,null,null,$3) v",[who,slug,cover]);
await assert.rejects(illustrated("listener"),{code:"P1402"});
const newEvent=await illustrated("speaker");
const roomRequest=await one("select gen_random_uuid() v");
const postOnce=(body="deneme",member="speaker",digit="a")=>one("select post_room_once($1,$2,'event',$3,$4,null,'test',null,null,null,gen_random_uuid(),repeat($5,64)) v",[member,slug,body,roomRequest,digit]);
await assert.rejects(postOnce("deneme","listener"),{code:"P1402"});
// A score change between opening the form and submitting must not consume
// the request, lose the event photo, or prevent a separate answer.
await db.exec("begin");
const eventKey=roomDraftKey("speaker",slug,"event");
const answerKey=roomDraftKey("speaker",slug,"answer",meetup);
const heldDraft={title:"test",body:"deneme",photo:{name:"okuma.png"}};
let localDrafts=updateRoomDraft(new Map(),eventKey,heldDraft);
const beforeDrop=localDrafts.get(eventKey);
await db.query("update discussion_replies set score=0 where thread_id=$1",[seriesId]);
const afterDrop=await feed("speaker");
assert.equal(afterDrop.score,399);
assert.match(roomScoreWarning("event",afterDrop.score,true),/Eksik puan 1\./);
await db.exec("savepoint score_drop");
await assert.rejects(postOnce(beforeDrop.body),{code:"P1402"});
await db.exec("rollback to savepoint score_drop");
assert.equal(await one("select count(*)::int v from book_room_posts where request_id=$1",[roomRequest]),0);
localDrafts=updateRoomDraft(localDrafts,answerKey,{body:"Buluşmaya katılacağım"});
assert.equal(roomScoreWarning("answer",afterDrop.score), "");
await one("select post_to_room('speaker',$1,'answer',$2,$3) v",[slug,localDrafts.get(answerKey).body,meetup]);
localDrafts=updateRoomDraft(localDrafts,answerKey,null);
assert.equal(localDrafts.get(eventKey),beforeDrop);
await db.query("update discussion_replies set score=1 where thread_id=$1",[seriesId]);
assert.equal(roomScoreWarning("event",(await feed("speaker")).score,true),"");
assert.equal(await one("select count(*)::int v from book_room_posts where request_id=$1",[roomRequest]),0);
assert.equal((await postOnce(beforeDrop.body)).duplicate,false);
assert.equal((await postOnce(beforeDrop.body)).duplicate,true);
await db.exec("rollback");
const sentOnce=await postOnce();
assert.equal(sentOnce.duplicate,false);
const originalPhoto=()=>one("select image_object v from book_room_posts where id=$1",[sentOnce.id]);
const firstPhoto=await originalPhoto();
assert.ok(firstPhoto);
await assert.rejects(postOnce("deneme","speaker","b"),{code:"P1404"});
assert.equal(await originalPhoto(),firstPhoto);
assert.deepEqual(await postOnce(),{id:sentOnce.id,duplicate:true});
await assert.rejects(postOnce("değişti"),{code:"P1404"});
assert.equal(await one("select count(*)::int v from book_room_posts where request_id=$1",[roomRequest]),1);
const roomPage=(kind,before=null)=>one("select room_page(null,$1,$2,null,$3) v",[slug,kind,before]);
// Being in the same book group does not grant private messaging access.
await db.exec("begin");
const conversation=()=>one("select reader_conversation('listener','speaker') v");
await one("select reader_relationship('speaker','member','listener','request') v");
await assert.rejects(conversation(),{code:"42501"});
await db.exec("rollback");
await db.exec("begin");
await one("select reader_relationship('speaker','member','listener','request') v");
await one("select reader_relationship('listener','member','speaker','accept') v");
const privatePost=await one("select reader_conversation('speaker','listener','Özel deneme',gen_random_uuid()) v");
assert.equal((await conversation()).items[0].id,privatePost.id);
for(const kind of ["chat","event"])assert.ok(!JSON.stringify(await roomPage(kind)).includes("Özel deneme"));
await db.exec("rollback");
const events=await roomPage("event");
assert.equal(events.items.find(r=>r.id===newEvent).has_image,true);
assert.equal(JSON.stringify(events).includes(cover),false);
await db.query("insert into book_room_posts(book_id,member,kind,body) select $1,'listener','chat',i::text from generate_series(1,57) i",[ed.book_id]);
const latest=await roomPage("chat");
assert.equal(latest.items.length,50);
assert.equal(latest.more,true);
const earlier=await roomPage("chat",latest.items.at(-1).id);
assert.equal(earlier.more,false);
assert.equal(new Set([...latest.items,...earlier.items].map(r=>r.id)).size,57);
assert.equal((await roomPage("chat",newEvent)).items.length,0);
const anchoredPage=id=>one("select room_at_post(null,$1,'chat',null,$2) v",[slug,id]);
const keptPage=await anchoredPage(earlier.items[0].id);
assert.deepEqual(keptPage.items,earlier.items);
assert.equal(keptPage.held,latest.items.at(-1).id);
assert.equal((await anchoredPage(newEvent)).held,null);
assert.equal((await anchoredPage(latest.items[0].id)).held,null);
assert.equal(keptPage.items[0].name,"***");
// Verify both the query and the public payload for chats, event cards and their replies.
const answerPage=who=>one("select room_page($1,$2,'answer',$3,null) v",[who,slug,meetup]);
const guestAnswers=await answerPage(null);
assert.equal(guestAnswers.items[0].body,"Katılıyorum");
const memberAnswers=await answerPage("speaker");
for(const page of [latest,earlier,keptPage,events,guestAnswers]){
 assert.ok(page.items.length>0);
 assert.equal(page.signed,false);
 assert.equal(page.score,null);
 assert.ok(page.items.every(item=>item.name==="***"&&item.member===null));
 const masked=await roomFeed(page,null,{from(){assert.fail("Misafir profil sorgusu")}});
 for(const item of masked.items){
   assert.equal(item.name,"***");
   assert.equal("member" in item||"handle" in item,false);
   assert.equal(roomPerson(masked,item,null,true),null);
 }
}
const signedAnswer=await roomFeed(memberAnswers,"speaker",null);
assert.equal(signedAnswer.items[0].name,"listener_name");
assert.equal(roomPerson(signedAnswer,signedAnswer.items[0],"speaker",true).target,"listener");
assert.equal(roomPerson(signedAnswer,signedAnswer.items[0],null,true),null);
const afterSignOut=await roomFeed(memberAnswers,null,null);
assert.deepEqual(afterSignOut,await roomFeed(guestAnswers,null,null));
await db.exec("insert into suhuf_pages(member,handle,display_name) values('speaker','kollektif','Kollektif')");
const page=()=>one("select suhuf_view('kollektif') v");
assert.equal(await page(),null);
await assert.rejects(db.exec("insert into suhuf_pages(member,handle,display_name) values('listener','kollektif','Kopya')"),{code:"23505"});
await db.exec("update suhuf_pages set visible=true,tabs=array['events','comments'] where member='speaker'");
assert.deepEqual((await page()).tabs,["events","comments"]);
assert.equal((await page()).items.some(i=>i.section==="answers"),false);
assert.equal((await page()).items.filter(i=>i.section==="events").length,3);
await db.query("update suhuf_pages set hidden=array[$1] where member='speaker'",["e-"+meetup]);
assert.equal((await page()).items.filter(i=>i.section==="events").length,2);
assert.equal((await page()).member,undefined);
await db.exec("update suhuf_pages set avatar=gen_random_uuid(),font='mono',motion=true,tint='#ab3434' where member='speaker'");
assert.equal((await page()).avatar,true);
assert.equal((await page()).wallpaper,false);
assert.equal((await page()).font,'mono');
await assert.rejects(db.exec("update suhuf_pages set tint='url(foo)'"),{code:'23514'});
await db.exec("update suhuf_pages set visible=false where member='speaker'");
assert.equal(await page(),null);
await db.exec("insert into suhuf_pages(member,handle,display_name,visible,tabs) values('reader','okur','Okur',true,array['books'])");
const booksPage=await one("select suhuf_view('okur') v");
assert.equal(booksPage.items.length,1);
const shelfKey=booksPage.items[0].key;
const shelfLink=async()=>sharedTarget(publicSuhufPage(await one("select suhuf_view('okur') v"),"okur"),"#books-"+shelfKey);
assert.deepEqual(await shelfLink(),booksPage.items[0]);
assert.deepEqual(Object.keys(booksPage.items[0]).sort(),["added","body","key","section","title"]);
await db.exec("begin");
await db.query("update suhuf_pages set hidden=array[$1::text] where member='reader'",[shelfKey]);
const publicBooks=()=>one("select jsonb_array_length(suhuf_view('okur')->'items') v");
assert.equal(await publicBooks(),0);
assert.equal(await shelfLink(),null);
assert.equal(await one("select count(*)::int v from suhuf_items('reader') where section='books'"),1);
await db.exec("update suhuf_pages set hidden='{}',tabs='{posts}' where member='reader'");
assert.equal(await publicBooks(),0);
assert.equal(await shelfLink(),null);
await db.exec("update suhuf_pages set tabs='{books}' where member='reader'");
assert.equal(await publicBooks(),1);
await db.exec("update user_books set verified=false where user_id='reader'");
assert.equal(await publicBooks(),0);
assert.equal(await shelfLink(),null);
await db.exec("rollback");
assert.ok(booksPage.items.every(r=>r.section==='books'&&!('seal_code' in r)));
await db.exec("insert into suhuf_posts(member,kind,title,body,source,pinned,published) values ('speaker','note','','draft','',false,false),('speaker','article','Başlık','article','',false,true),('speaker','quote','','quote','Rubailer',true,true)");
assert.equal(await page(),null);
await db.exec("update suhuf_pages set visible=true where member='speaker'");
assert.equal((await page()).items.some(i=>i.section==="posts"),false);
await db.exec("update suhuf_pages set tabs=array['posts'] where member='speaker'");
const posted=await page();
assert.deepEqual(posted.items.map(i=>i.body),["quote","article"]);
assert.equal((await one("select suhuf_post_list('speaker',true) v")).length,3);
await db.query("update suhuf_pages set hidden=array[$1] where member='speaker'",[posted.items[0].key]);
assert.deepEqual((await page()).items.map(i=>i.body),["article"]);
const object=await one("select gen_random_uuid() v");
const articleId=posted.items[1].key.slice(2);
const attachment=viewer=>one("select suhuf_attachment($1,$2) v",[articleId,viewer]);
await db.query("update suhuf_posts set media_kind='image',media_object=$1 where id=$2",[object,articleId]);
assert.equal(await attachment(null),object);
assert.equal((await page()).items[0].media,"image");
assert.ok(!JSON.stringify(await page()).includes(object));
await db.query("update suhuf_pages set hidden=array[$1] where member='speaker'",[posted.items[1].key]);
assert.equal(await attachment("other"),null);
assert.equal(await attachment("speaker"),object);
await db.exec("update suhuf_pages set hidden='{}',tabs='{}' where member='speaker'");
assert.equal(await attachment(null),null);
await db.exec("update suhuf_pages set tabs=array['posts'],visible=false where member='speaker'");
assert.equal(await attachment(null),null);
await db.query("update suhuf_posts set published=false where id=$1",[articleId]);
await db.exec("update suhuf_pages set visible=true where member='speaker'");
assert.equal(await attachment("listener"),null);
await db.exec("insert into suhuf_pages(member,handle,display_name,visible) values('listener','dinleyen','Okur',true)");
const quote=()=>one("insert into suhuf_posts(member,kind,body,published,quoted_post) values('listener','note','Kendi notum',true,$1) returning id v",[articleId]);
await assert.rejects(quote(),{code:"P1501"});
await db.query("update suhuf_posts set published=true where id=$1",[articleId]);
await quote();
const cited=async()=> (await one("select suhuf_view('dinleyen') v")).items[0];
assert.equal((await cited()).reference.handle,"kollektif");
assert.equal((await cited()).reference.media,"image");
assert.ok(!JSON.stringify(await cited()).includes(object));
await db.query("update suhuf_posts set body='Son düzenleme' where id=$1",[articleId]);
assert.equal((await cited()).reference.excerpt,"Son düzenleme");
await db.query("update suhuf_pages set hidden=array[$1] where member='speaker'",["p-"+articleId]);
assert.equal((await cited()).reference,null);
assert.equal(await attachment("listener"),null);
assert.equal((await cited()).body,"Kendi notum");
assert.ok(!JSON.stringify(await cited()).includes(articleId));
await db.exec("update suhuf_pages set hidden='{}',tabs='{}' where member='speaker'");
assert.equal((await cited()).reference,null);
assert.equal(await attachment("listener"),null);
await db.exec("update suhuf_pages set visible=false,tabs=array['posts'] where member='speaker'");
assert.equal((await cited()).reference,null);
assert.equal(await attachment("listener"),null);
await assert.rejects(quote(),{code:"P1501"});
await db.exec("update suhuf_pages set visible=true,tabs=array['posts','youtube'] where member='speaker';insert into suhuf_sources(member,network,secret_hash,mode) values('speaker','youtube',repeat('a',64),'only')");
const incoming=(ref,open=true)=>one("select receive_suhuf(repeat('a',64),'youtube',$1,'https://youtu.be/abcdefghijk','Title','text',$2) v",[ref,open]);
const imported=async()=> (await page()).items.filter(i=>i.network);
assert.equal(await incoming("one"),true);
assert.equal(await incoming("one"),false);
assert.equal((await imported()).length,1);
await db.exec("update suhuf_sources set mode='both'");
await incoming("two");await incoming("private",false);
assert.equal((await imported()).length,3);
await db.exec("update suhuf_sources set mode='draft'");
await incoming("three");
assert.equal((await imported()).length,3);
await db.exec("update suhuf_imports set placement='both' where external_id='three'");
assert.equal((await imported()).length,5);
await db.exec("update suhuf_pages set tabs=array['posts'] where member='speaker'");
assert.equal((await imported()).length,0);
await db.exec("update suhuf_sources set secret_hash=null");
await assert.rejects(incoming("revoked"),{code:"P1601"});
// Two translations of one work remain separate purchases and seal targets.
await db.exec("reset role");
await db.exec(`
 insert into classic_editions(id,work_id,language,is_original,price_kurus,source_kind,source_ref,book_id)
 select '1497-tr-b',work_id,language,false,13900,'private','second.epub',book_id from classic_editions where id='1497-tr';
 insert into profiles(id) values('second-reader');
 insert into seal_codes(code,book_id,product_number,language_code)
 select 'seal-second-translation',book_id,id,language from classic_editions where id='1497-tr-b';
 set role service_role;
 select claim_target_seal('second-reader','seal-second-translation','platon-devlet');
`);
assert.equal(await one("select product_number v from active_book_seals where user_id='second-reader'"),"1497-tr-b");
for(const id of ["1497-tr","1497-tr-b"])
 assert.equal(await one("select add_classic_edition('second-reader',$1) v",[id]),"pending");
assert.equal(await one("select count(*)::int v from classic_library where member_id='second-reader' and status='pending'"),2);
await db.exec("reset role");
await assert.rejects(db.exec(`insert into classic_editions(id,work_id,language,is_original,source_kind,source_ref,book_id)
 select '1497-grc-b',work_id,language,true,source_kind,source_ref,book_id from classic_editions where id='1497-grc'`),{code:"23505"});
const diagnostic=readFileSync(new URL("../supabase/staging/checkReaderSetup.sql",import.meta.url),"utf8");
async function inspectSetup(){
 const {rows}=await db.query(diagnostic);
 assert.equal(rows.length,6);
 return Object.fromEntries(rows.map(row=>[row.component,row.status]));
}
await db.exec("begin read only");
assert.deepEqual(Object.values(await inspectSetup()),Array(6).fill("ok"));
await db.exec("rollback");
await db.exec("begin; alter table reader_messages rename column request_id to missing_id");
assert.equal((await inspectSetup()).reader_messages,"missing_columns");
await db.exec("rollback; begin; grant select on reader_messages to authenticated");
assert.equal((await inspectSetup()).reader_messages,"unexpected_access");
await db.exec("rollback; begin; drop function reader_conversation(text,text,text,uuid,uuid); drop table reader_messages");
const missing=await inspectSetup();
assert.equal(missing.reader_messages,"missing");
assert.equal(missing.reader_conversation,"missing");
assert.equal(missing.room_page,"ok");
await db.exec("rollback");
await db.close();
console.log((upgrade?"Incremental upgrade":order.length+" migrations")+"; 20 works, 22 editions, search, library, seal, comment and vote OK");
