alter table public.book_selection_rounds add column recorded_by text, add column selection_mean numeric, add column cutoff numeric;
alter table public.contributions add column excluded_at_edition integer;
grant insert on public.book_selection_rounds,public.book_selection_entries to service_role;

create function public.review_book_round(p_slug text)
returns jsonb language sql stable security invoker set search_path='' as $$
with preview as (select public.preview_book_round(p_slug) as info),
details as (
 select info || jsonb_build_object(
   'selected',coalesce((select jsonb_agg(item || jsonb_build_object('content',c.content,'author',p.username) order by n)
      from jsonb_array_elements(info->'selected') with ordinality as picked(item,n)
      join public.contributions c on c.id=(item->>'id')::uuid
      left join public.profiles p on p.id=c.user_id),'[]'::jsonb),
   'excluded',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'score',c.score,'content',c.content) order by c.id)
      from public.rank_book_comments(p_slug) c
      where c.status='active' and c.score<=(info->>'cutoff')::numeric
      and not exists(select 1 from public.book_selection_entries e where e.contribution_id=c.id)
      and not exists(select 1 from jsonb_array_elements(info->'selected') s where (s->>'id')::uuid=c.id)),'[]'::jsonb)
 ) as report from preview
)
select report || jsonb_build_object('version',md5(report::text)) from details;
$$;

create function public.record_book_round(p_slug text,p_version text,p_admin text)
returns integer language plpgsql security invoker set search_path='' as $$
declare work uuid; snapshot jsonb; issue integer;
begin
 select id into strict work from public.books where slug=p_slug for update;
 perform 1 from public.selection_policy for share;
 perform 1 from public.contributions where book_id=work order by id for update;
 snapshot:=public.review_book_round(p_slug);
 if snapshot->>'version' is distinct from p_version or (snapshot->>'remaining')::int<>0 or nullif(trim(p_admin),'') is null then
   raise exception using errcode='P1201',message='review required';
 end if;
 issue:=(snapshot->>'edition')::int;
 insert into public.book_selection_rounds(book_id,edition,threshold,carried,recorded_by,selection_mean,cutoff)
 values(work,issue,(snapshot->>'threshold')::int,(snapshot->>'nextThreshold')::int-40,p_admin,(snapshot->>'mean')::numeric,(snapshot->>'cutoff')::numeric);
 insert into public.book_selection_entries(book_id,edition,contribution_id,score)
 select work,issue,(item->>'id')::uuid,(item->>'score')::bigint from jsonb_array_elements(snapshot->'selected') item;
 update public.contributions set status='excluded',excluded_at_edition=issue
 where book_id=work and id in (select (item->>'id')::uuid from jsonb_array_elements(snapshot->'excluded') item);
 return issue;
end $$;
revoke all on function public.review_book_round(text),public.record_book_round(text,text,text) from public,anon,authenticated;
grant execute on function public.review_book_round(text),public.record_book_round(text,text,text) to service_role;
