// Generate SQL for review only. Never opens a database connection.
import {pathToFileURL} from "node:url";
import {writtenPreview} from "./previewFresh.mjs";

export function previewPublisherSections(){
 const source=writtenPreview();
 const start=source.indexOf("create function public.submit_written_section(");
 const end=source.indexOf("grant execute on function public.submit_written_section(",start);
 const stop=source.indexOf(";",end);
 if(start<0||end<start||stop<end)throw Error("Missing written section function");
 const definition=source.slice(start,stop+1).replace(/^create function/,"create or replace function");
 return `-- Dedicated preview only. Requires publisher_pages and the original written_sections.
begin;
set local lock_timeout='5s';
lock table public.written_sections in access exclusive mode;
do $$ begin
 if to_regclass('public.publisher_pages') is null
 or to_regprocedure('public.submit_written_section(text,text,text,text,text,text,text,text,jsonb,text[])') is null
 or not exists (
  select 1 from pg_constraint c join pg_attribute a on a.attrelid=c.conrelid and a.attname='origin'
  where c.conrelid='public.written_sections'::regclass and c.conname='written_sections_origin_fkey'
    and c.contype='f' and c.confrelid='public.classic_editions'::regclass and c.conkey=array[a.attnum]
 ) or exists(select 1 from public.written_sections where origin like 'pub-%')
 then raise exception 'Unexpected written_sections baseline'; end if;
end $$;
alter table public.written_sections
 add column classic_origin text generated always as (case when origin not like 'pub-%' then origin end) stored references public.classic_editions(id),
 add column publisher_origin text generated always as (case when origin like 'pub-%' then origin end) stored references public.books(slug),
 add check (publisher_origin is null or cardinality(linked)=0);
alter table public.written_sections drop constraint written_sections_origin_fkey;
${definition}
commit;`;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 process.stdout.write(previewPublisherSections());
