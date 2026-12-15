create table public.selection_policy(
 singleton boolean primary key default true check(singleton),
 removal_floor integer not null check(removal_floor < 0),
 changed_at timestamptz not null default now(),
 changed_by text
);
insert into public.selection_policy(removal_floor) values(-200);
alter table public.selection_policy enable row level security;
revoke all on public.selection_policy from public,anon,authenticated;
grant select,update on public.selection_policy to service_role;

create function public.preview_book_round(p_slug text)
returns jsonb language sql stable security invoker set search_path='' as $$
with progress as (
 select public.book_selection_progress(p_slug) as data
), unique_rows as (
 select distinct on (c.user_id,btrim(c.content)) c.id,c.score,c.created_at,c.content
 from public.rank_book_comments(p_slug) c
 where c.status='active' and nullif(btrim(c.content),'') is not null
 and not exists (select 1 from public.book_selection_entries e
 join public.contributions old on old.id=e.contribution_id
 where e.book_id=c.book_id and old.user_id=c.user_id and btrim(old.content)=btrim(c.content))
 order by c.user_id,btrim(c.content),c.created_at,c.id
), ranked as (
 select u.*,row_number() over(order by score desc,created_at desc nulls last,id) as position
 from unique_rows u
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
 'flagged',(select count(*) from ranked r where r.score<=cutoff and not exists(select 1 from candidates c where c.id=r.id)),
 'nextThreshold',case when (data->>'remaining')::int=0 then (data->>'waiting')::int-(data->>'places')::int+40 end
) from progress cross join limits;
$$;
revoke all on function public.preview_book_round(text) from public,anon,authenticated;
grant execute on function public.preview_book_round(text) to service_role;
