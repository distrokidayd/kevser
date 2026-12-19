-- Keep a unique original per language while distinguishing translations by edition ID.
alter table public.classic_editions drop constraint classic_editions_work_id_language_key;
create unique index classic_original_per_language
 on public.classic_editions(work_id,language) where is_original;
create index classic_editions_by_work_language
 on public.classic_editions(work_id,language,id);
