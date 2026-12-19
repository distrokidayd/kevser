-- Run after the reply score migration. Keep the full waiting list for moderation.
alter table public.selection_policy
 add column minimum_main integer not null default 200 check(minimum_main>=0),
 add column minimum_overall integer not null default 300 check(minimum_overall>=0);

create function public.qualified_entries(p_slug text)
returns table(id uuid,score bigint,created_at timestamp,content text)
language sql stable security invoker set search_path='' as $$
 select w.* from public.waiting_book_entries(p_slug) w
 cross join public.selection_policy p
 where w.score>=p.minimum_main or w.score+coalesce((
   select sum(r.score) from public.discussion_threads t
   join public.discussion_replies r on r.thread_id=t.id
   where t.contribution_id=w.id and r.status='active'
 ),0)>=p.minimum_overall
$$;
revoke all on function public.qualified_entries(text) from public,anon,authenticated;
grant execute on function public.qualified_entries(text) to service_role;

create or replace function public.book_selection_progress(p_slug text)
returns jsonb language sql stable security invoker set search_path='' as $$
with last_round as (
  select r.edition,r.carried from public.book_selection_rounds r
  join public.books b on b.id=r.book_id where b.slug=p_slug
  order by r.edition desc limit 1
), summary as (
  select coalesce((select edition from last_round),1)+1 as edition,
    coalesce((select carried from last_round),0)+40 as threshold,
    count(*) as waiting from public.qualified_entries(p_slug)
)
select jsonb_build_object('edition',edition,'threshold',threshold,'waiting',waiting,
 'minimumMain',minimum_main,'minimumOverall',minimum_overall,'places',(threshold+1)/2,'remaining',greatest(0,threshold-waiting)) from summary cross join public.selection_policy;
$$;
create or replace function public.preview_book_round(p_slug text)
returns jsonb language sql stable security invoker set search_path='' as $$
with progress as (
 select public.book_selection_progress(p_slug) as data
), ranked as (
 select u.*,row_number() over(order by score desc,created_at desc nulls last,id) as position
 from public.qualified_entries(p_slug) u
), candidates as (
 select r.* from ranked r,progress p
 where (p.data->>'remaining')::int=0 and r.position<=(p.data->>'places')::int
), scores as (
 select e.score from public.book_selection_entries e join public.books b on b.id=e.book_id where b.slug=p_slug
 union all select score from candidates
), stats as (
 select avg(score) as mean from scores where exists(select 1 from candidates)
), limits as (
 select mean,case when -mean<=removal_floor then -mean end as cutoff from stats cross join public.selection_policy
)
select data || jsonb_build_object(
 'mean',mean,'cutoff',cutoff,
 'selected',coalesce((select jsonb_agg(jsonb_build_object('id',id,'score',score,'excerpt',left(content,120)) order by position) from candidates),'[]'::jsonb),
 'flagged',(select count(*) from public.waiting_book_entries(p_slug) r where r.score<=cutoff and not exists(select 1 from candidates c where c.id=r.id)),
 'nextThreshold',case when (data->>'remaining')::int=0 then (data->>'waiting')::int-(data->>'places')::int+40 end
) from progress cross join limits;
$$;
create or replace function public.review_book_round(p_slug text)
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
      'qualified',exists(select 1 from public.qualified_entries(p_slug) q where q.id=c.id),'type',entry.type,'author',p.username,'mediaVersion',md5(to_jsonb(m)::text)) order by c.id)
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
