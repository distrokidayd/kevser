create or replace function public.submit_book_comment(p_member text, p_slug text, p_content text, p_language text default 'auto')
returns uuid language plpgsql security invoker set search_path='' as $$
declare work uuid; existing uuid; start_day timestamp;
begin
 if p_member is null or p_content is null or p_content !~ '[^[:space:]]' then raise exception using errcode='22023',message='invalid'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_member,101));
 select b.id into work from public.books b join public.active_book_seals u on u.book_id=b.id
 where b.slug=p_slug and u.user_id=p_member limit 1 for share of u;
 if work is null then raise exception using errcode='P1001',message='seal required'; end if;
 select id into existing from public.contributions where user_id=p_member and book_id=work and content=trim(p_content) and type='commentary' limit 1;
 if existing is not null then return existing; end if;
 start_day:=date_trunc('day',now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul' at time zone 'UTC';
 if (select count(*) from public.contributions where user_id=p_member and created_at>=start_day)>=3 then raise exception using errcode='P1002',message='daily limit'; end if;
 insert into public.contributions(user_id,book_id,content,type,source_language) values(p_member,work,trim(p_content),'commentary',coalesce(nullif(p_language,''),'auto')) returning id into existing;
 return existing;
end $$;
revoke all on function public.submit_book_comment(text,text,text,text) from public,anon,authenticated;
grant execute on function public.submit_book_comment(text,text,text,text) to service_role;

-- Run only in a dedicated preview DB before enabling KEVSER_WRITTEN_V2.
create table public.written_sections (
 contribution_id uuid primary key references public.contributions(id) on delete cascade,
 origin text not null,
 linked text[] not null default '{}',
 title text not null check(char_length(title) between 1 and 60),
 summary text not null check(char_length(summary)<=140),
 category text not null check(char_length(category) between 1 and 40),
 section jsonb not null,
 classic_origin text generated always as (case when origin not like 'pub-%' then origin end) stored references public.classic_editions(id),
 publisher_origin text generated always as (case when origin like 'pub-%' then origin end) stored references public.books(slug),
 check (publisher_origin is null or cardinality(linked)=0)
);
alter table public.written_sections enable row level security;
revoke all on public.written_sections from public,anon,authenticated;
grant select,insert on public.written_sections to service_role;
create function public.submit_written_section(p_member text,p_slug text,p_origin text,p_content text,p_language text,p_title text,p_summary text,p_category text,p_section jsonb,p_linked text[])
returns uuid language plpgsql security invoker set search_path='' as $$
declare prior_id uuid; result_id uuid; source_work text; source_book uuid;
begin
 if p_slug like 'pub-%' then
   select b.id into source_book from public.publisher_pages h
   cross join lateral jsonb_array_elements(h.live->'books') item
   join public.books b on b.slug=p_slug
   where p_slug='pub-'||h.id||'-'||(item->>'id') and item->>'visible'='true'
   for share of h;
   if not found or p_origin is distinct from p_slug or cardinality(p_linked) is distinct from 0
   then raise exception using errcode='22023',message='edition mismatch';end if;
 else
 select e.work_id,e.book_id into source_work,source_book
 from public.classic_editions e join public.books b on b.id=e.book_id
 where e.id=p_origin and b.slug=p_slug for share of e;
 if not found or p_linked is null or p_origin=any(p_linked) or
    cardinality(p_linked)<>(select count(*) from public.classic_editions e
       where e.work_id=source_work and e.book_id=source_book and e.id=any(p_linked))
 then raise exception using errcode='22023',message='edition mismatch';end if;
 end if;
 perform pg_advisory_xact_lock(hashtextextended(p_member,101));
 select id into prior_id from public.contributions where book_id=source_book and user_id=p_member and content=trim(p_content) and type='commentary' limit 1;
 result_id:=public.submit_book_comment(p_member,p_slug,p_content,p_language);
 -- Existing comments must never be relabelled by a second submission.
 if exists(select 1 from public.written_sections where contribution_id=result_id) then
   if exists(select 1 from public.written_sections w join public.contributions c on w.contribution_id=c.id
      where w.contribution_id=result_id and w.origin=p_origin and w.title=p_title and w.summary=p_summary
      and w.category=p_category and w.section=p_section and w.linked=p_linked and c.source_language=p_language)
   then return result_id; end if;
   raise exception using errcode='P1003',message='duplicate';
 end if;
 if prior_id is not null
 then raise exception using errcode='P1003',message='duplicate'; end if;
 insert into public.written_sections(contribution_id,origin,linked,title,summary,category,section)
 values(result_id,p_origin,p_linked,p_title,p_summary,p_category,p_section);
 return result_id;
end $$;
revoke all on function public.submit_written_section(text,text,text,text,text,text,text,text,jsonb,text[]) from public,anon,authenticated;
grant execute on function public.submit_written_section(text,text,text,text,text,text,text,text,jsonb,text[]) to service_role;
