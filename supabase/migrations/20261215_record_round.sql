alter table public.book_selection_rounds add column recorded_by text, add column selection_mean numeric, add column cutoff numeric;
alter table public.contributions add column excluded_at_edition integer;
grant insert on public.book_selection_rounds,public.book_selection_entries to service_role;

create function public.review_book_round(p_slug text)
returns jsonb language sql stable security invoker set search_path='' as $$
with preview as materialized (select public.preview_book_round(p_slug) as info, changed_at as policy_version
 from public.selection_policy where singleton),
details as materialized (
 select info || jsonb_build_object(
   'policyVersion',policy_version,
   'selected',coalesce((select jsonb_agg(item || jsonb_build_object('content',c.content,'author',p.username,
      'type',c.type,'mediaVersion',md5(to_jsonb(m)::text)) order by n)
      from jsonb_array_elements(info->'selected') with ordinality as picked(item,n)
      join public.contributions c on c.id=(item->>'id')::uuid
      left join public.contribution_media m on m.contribution_id=c.id
      left join public.profiles p on p.id=c.user_id),'[]'::jsonb),
   'potential',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'score',c.score,'content',c.content,
      'type',entry.type,'author',p.username,'mediaVersion',md5(to_jsonb(m)::text)) order by c.id)
      from public.waiting_book_entries(p_slug) c
      join public.contributions entry on entry.id=c.id
      left join public.profiles p on p.id=entry.user_id
      left join public.contribution_media m on m.contribution_id=c.id
      where (info->>'mean')::numeric>=1 and c.score<=-(info->>'mean')::numeric
      and not exists(select 1 from jsonb_array_elements(info->'selected') s where (s->>'id')::uuid=c.id)),'[]'::jsonb)
 ) as report from preview
)
select report || jsonb_build_object('version',md5(report::text),
 'excluded',case when report->>'cutoff' is null then '[]'::jsonb else report->'potential' end) from details;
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
 insert into public.user_notifications(user_id,title,message,type,is_read)
 select c.user_id,'Katkılarınız yayımlandı',
   coalesce(nullif(b.title,''),b.slug)||' adlı eserin '||issue||'. baskısında '||count(*)||' katkınız yer aldı.',
   'publication:'||b.slug||':'||issue,false
 from public.book_selection_entries e
 join public.books b on b.id=e.book_id
 join public.contributions c on c.id=e.contribution_id and c.book_id=e.book_id
 where e.book_id=work and e.edition=issue and nullif(trim(c.user_id),'') is not null
 group by c.user_id,b.title,b.slug;
 update public.contributions set status='excluded',excluded_at_edition=issue
 where book_id=work and id in (select (item->>'id')::uuid from jsonb_array_elements(snapshot->'excluded') item);
 return issue;
end $$;
revoke all on function public.review_book_round(text),public.record_book_round(text,text,text) from public,anon,authenticated;
grant execute on function public.review_book_round(text),public.record_book_round(text,text,text) to service_role;
