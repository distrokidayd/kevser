create table public.book_selection_rounds (
  book_id uuid not null references public.books(id),
  edition integer not null check(edition >= 2),
  threshold integer not null check(threshold >= 40),
  carried integer not null check(carried >= 0),
  published_at timestamptz not null default now(),
  primary key(book_id,edition)
);
create table public.book_selection_entries (
  book_id uuid not null,
  edition integer not null,
  contribution_id uuid primary key references public.contributions(id),
  score bigint not null,
  foreign key(book_id,edition) references public.book_selection_rounds(book_id,edition)
);
alter table public.book_selection_rounds enable row level security;
alter table public.book_selection_entries enable row level security;
revoke all on public.book_selection_rounds,public.book_selection_entries from public,anon,authenticated;
grant select on public.book_selection_rounds,public.book_selection_entries to service_role;

create function public.waiting_book_entries(p_slug text)
returns table(id uuid,score bigint,created_at timestamp,content text)
language sql stable security invoker set search_path='' as $$
  select distinct on (c.user_id,c.type,case when c.type='commentary' then btrim(c.content) else c.id::text end)
    c.id,c.score,c.created_at,c.content
  from public.rank_book_comments(p_slug) c
  where c.status='active' and nullif(btrim(c.content),'') is not null
  and not exists (select 1 from public.contributions old
    where c.type='commentary' and old.book_id=c.book_id and old.type=c.type and old.status='excluded'
    and old.user_id=c.user_id and btrim(old.content)=btrim(c.content))
  and not exists (select 1 from public.book_selection_entries e
    join public.contributions old on old.id=e.contribution_id
    where e.book_id=c.book_id and (old.id=c.id or (c.type='commentary' and old.type=c.type
      and old.user_id=c.user_id and btrim(old.content)=btrim(c.content))))
  order by c.user_id,c.type,case when c.type='commentary' then btrim(c.content) else c.id::text end,c.created_at,c.id
$$;
revoke all on function public.waiting_book_entries(text) from public,anon,authenticated;
grant execute on function public.waiting_book_entries(text) to service_role;

create function public.book_selection_progress(p_slug text)
returns jsonb language sql stable security invoker set search_path='' as $$
with last_round as (
  select r.edition,r.carried from public.book_selection_rounds r
  join public.books b on b.id=r.book_id where b.slug=p_slug
  order by r.edition desc limit 1
), summary as (
  select coalesce((select edition from last_round),1)+1 as edition,
    coalesce((select carried from last_round),0)+40 as threshold,
    count(*) as waiting from public.waiting_book_entries(p_slug)
)
select jsonb_build_object('edition',edition,'threshold',threshold,'waiting',waiting,
 'places',(threshold+1)/2,'remaining',greatest(0,threshold-waiting)) from summary;
$$;
revoke all on function public.book_selection_progress(text) from public,anon,authenticated;
grant execute on function public.book_selection_progress(text) to service_role;
