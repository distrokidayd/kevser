import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
import {publicReply} from "../app/lib/readerReplies.mjs";
const {PGlite}=await import(process.argv[2]?pathToFileURL(process.argv[2]).href:"@electric-sql/pglite");
const db=new PGlite();
try{
 await db.exec(`
 create role anon; create role authenticated; create role service_role;
 create table contributions(id uuid primary key default gen_random_uuid(),user_id text,book_id uuid default gen_random_uuid(),type text,status text default 'active');
 create table discussion_threads(id uuid primary key default gen_random_uuid(),contribution_id uuid);
 create table discussion_replies(id uuid primary key default gen_random_uuid(),user_id text,thread_id uuid,status text default 'active');
 create table user_books(id serial primary key,user_id text,book_id uuid,verified boolean,seal_code text);
 create table seal_codes(code text primary key,book_id uuid,used_by text,is_used boolean,language_code text,product_number text);
 insert into contributions(user_id,type) values('author','commentary');
 insert into discussion_threads(contribution_id) select id from contributions;
 insert into discussion_replies(thread_id,user_id) select id,'reader' from discussion_threads;
 insert into user_books(user_id,book_id,verified,seal_code) select u,book_id,true,u from contributions cross join unnest(array['reader','author']) u;
 insert into seal_codes(code,book_id,used_by,is_used) select user_id,book_id,user_id,true from user_books;
 `);
 for(const file of ["20261215_active_book_seals","20261218_reply_author"])
   await db.exec(readFileSync("supabase/migrations/"+file+".sql","utf8"));
 const call=(name,n,text="cevap",mark=true)=>db.query("select respond_to_reply($1,id,$2,$3,$4) as version from discussion_replies",[name,text,mark,n]);
 const read=async()=>publicReply((await db.query("select * from discussion_replies")).rows[0]);
 await assert.rejects(call("reader",0),{code:"P1001"});
 assert.equal((await call("author",0)).rows[0].version,1);
 assert.equal((await read()).author_nomination,true);
 await assert.rejects(call("author",0,"stale"),{code:"P1002"});
 assert.equal((await read()).author_answer,"cevap");
 await db.exec("update discussion_replies set status='suspended'");
 assert.equal((await read()).author_answer,undefined);
 await assert.rejects(call("author",1),{code:"P1001"});
 await db.exec("update discussion_replies set status='active';update user_books set verified=false");
 await assert.rejects(call("author",1),{code:"P1001"});
 await db.exec("update user_books set verified=true");
 await call("author",1,"",false);
 assert.equal((await read()).author_nomination,false);
 assert.equal((await read()).author_answer,"");
 console.log("PASS · author, seal, moderation, stale revisions and nomination withdrawal");
}finally{await db.close()}
