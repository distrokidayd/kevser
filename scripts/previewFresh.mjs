// Offline generator for a NEW dedicated preview project. No database credentials.
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const dir=new URL("../supabase/migrations/",import.meta.url);
export const readerUpdates=[
 "20261218_reply_author.sql","20261218_reply_vote.sql","20261218_vote_candles.sql",
 "20261219_unweighted_replies.sql","20261219_qualified_selection.sql","20261219_reply_series.sql","20261219_reply_nominations.sql","20261219_owner_removal.sql","20261219_reply_fields.sql","20261219_reply_media.sql","20261219_book_room.sql","20261219_event_images.sql","20261219_suhuf.sql","20261219_suhuf_style.sql","20261219_suhuf_posts.sql","20261219_suhuf_media.sql","20261219_suhuf_quotes.sql","20261219_suhuf_imports.sql","20261219_parallel_translations.sql","20261219_linked_reply_totals.sql","20261219_review_reply_details.sql","20261220_room_requests.sql","20261220_room_anchor.sql","20261221_selection_sources.sql","20261226_classic_offer.sql","20261231_publisher_pages.sql"
];
export function migrationSql(file){
 const sql=readFileSync(new URL(file,dir),"utf8");
 // The standalone candle migration is wrapped by the installation transaction.
 return file==="20261218_vote_candles.sql"?sql.replace(/^begin;\r?$/m,"").replace(/^commit;\r?$/m,""):sql;
}
export const order=["20261204_classic_library",...[
 "classic_book_ids","claim_book_seal","target_seal","active_book_seals","media_entry",
 "rank_book_comments","book_selection_progress","book_comment_sections","preview_round","record_round",
 "book_vote","guard_selection_vote","submit_book_comment","suggest_translation","discussion_reply",
 "publisher_review","appeal_resolution","submit_publisher","review_application"
].map(n=>"20261215_"+n)].map(n=>n+".sql").concat(readerUpdates);

export const baseline=`
set local search_path = public, pg_catalog;
do $$ begin
 if exists(select from pg_class where relnamespace='public'::regnamespace and relkind in ('r','p','v','m','f'))
 then raise exception 'Preview requires an empty public schema'; end if;
end $$;
create table profiles(id text primary key, username text,email text,native_language text,site_language text,
 known_languages jsonb default '[]',is_publisher boolean default false,role text default 'user',publisher_status text,created_at timestamp default now());
create table books(id uuid primary key default gen_random_uuid(),slug text unique,title text,author text,created_at timestamp default now());
create table user_books(id uuid primary key default gen_random_uuid(),user_id text,book_id uuid references books,verified boolean default false,seal_code text,created_at timestamp default now());
create table seal_codes(id uuid primary key default gen_random_uuid(),code text unique,book_id uuid references books,used_by text,is_used boolean default false,
 language_code text,product_number text,used_at timestamp,author_code text,content_area text,contributor_code text,checksum text,created_by text,
 publisher_code text,genre_code text,created_at timestamp default now());
create table contributions(id uuid primary key default gen_random_uuid(),book_id uuid references books,user_id text,content text,type text,status text default 'active',source_language text,created_at timestamp default now());
create table contribution_votes(id uuid primary key default gen_random_uuid(),contribution_id uuid references contributions,user_id text,value int check(value<>0),unique(contribution_id,user_id),created_at timestamp default now());
create table contribution_translations(id uuid primary key default gen_random_uuid(),contribution_id uuid references contributions,source_language text,target_language text,
 original_content text,translated_content text,provider text,created_at timestamptz default now(),unique(contribution_id,target_language));
create table discussion_threads(id uuid primary key default gen_random_uuid(),contribution_id uuid unique references contributions,started_by text,created_at timestamp default now());
create table discussion_replies(id uuid primary key default gen_random_uuid(),thread_id uuid references discussion_threads,user_id text,content text,created_at timestamp default now());
create table reports(id uuid primary key default gen_random_uuid(),contribution_id uuid references contributions,reply_id uuid references discussion_replies,
 reported_by text,reason text,admin_decision text,admin_decided_at timestamptz,admin_decided_by text,publisher_votes jsonb,created_at timestamp default now());
create table appeals(id uuid primary key default gen_random_uuid(),report_id uuid references reports,contribution_id uuid references contributions,user_id text,status text default 'pending',reason text,
 admin_decision text,admin_decided_at timestamptz,admin_decided_by text,created_at timestamptz default now());
create table publisher_applications(id uuid primary key default gen_random_uuid(),user_id text,status text,full_name text,email text,phone text,experience text,reason text,
 denomination text,address text,pen_name text,religion text,admin_decision text,admin_decided_by text,admin_decided_at timestamptz,created_at timestamptz default now());
create table user_notifications(id uuid primary key default gen_random_uuid(),user_id text,title text,message text,type text,is_read boolean default false,created_at timestamptz default now());
create table platform_settings(id uuid primary key default gen_random_uuid(),key text unique,value text,updated_at timestamp default now());
do $$ declare t text; begin
 foreach t in array array['profiles','books','user_books','seal_codes','contributions','contribution_votes','contribution_translations',
 'discussion_threads','discussion_replies','reports','appeals','publisher_applications','user_notifications','platform_settings'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select,insert,update on public.%I to service_role',t);
 end loop;
end $$;
`;

export function writtenPreview(){
 return readFileSync(new URL("../supabase/staging/writtenSections.sql",import.meta.url),"utf8");
}
export function relationPreview(){
 return readFileSync(new URL("../supabase/staging/readerRelations.sql",import.meta.url),"utf8");
}
export function messagePreview(){
 return readFileSync(new URL("../supabase/staging/readerMessages.sql",import.meta.url),"utf8");
}
export function creditPreview(){
 return readFileSync(new URL("../supabase/staging/editionCredits.sql",import.meta.url),"utf8");
}
export function freshPreview(){
 return ["begin;",baseline,...order.map(migrationSql),writtenPreview(),relationPreview(),messagePreview(),creditPreview(),"commit;"].join("\n");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)process.stdout.write(freshPreview());
