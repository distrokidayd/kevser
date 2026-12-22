create table public.suhuf_pages(
 member text primary key references public.profiles(id),
 handle text unique not null check(handle ~ '^[a-z0-9_]{3,32}$'),
 display_name text not null check(length(trim(display_name)) between 1 and 80),
 bio text not null default '' check(length(bio)<=500),
 visible boolean not null default false,
 tabs text[] not null default array['posts'],
 hidden text[] not null default '{}',
 theme text not null default 'paper' check(theme in ('paper','night','rose')),
 two_columns boolean not null default true,
 revision integer not null default 1,
 check(tabs <@ array['posts','comments','answers','printed','translations','events','books','works'])
);
alter table public.suhuf_pages enable row level security;
revoke all on public.suhuf_pages from public,anon,authenticated;
grant select,insert,update on public.suhuf_pages to service_role;

create function public.suhuf_items(p_member text)
returns table(section text,key text,title text,body text,added timestamptz)
language sql stable security invoker set search_path='' as $$
 select k.section,'c-'||c.id,coalesce(b.title,b.slug),c.content,c.created_at at time zone 'UTC'
 from public.contributions c join public.books b on b.id=c.book_id
 cross join lateral (select case when c.type='translation' then 'translations' else 'comments' end as section
 union all select 'printed' where exists(select 1 from public.book_selection_entries e where e.contribution_id=c.id)) k
 where c.user_id=p_member and c.status='active'
 union all
 select 'answers','r-'||r.id,coalesce(b.title,b.slug),r.content,r.created_at at time zone 'UTC'
 from public.discussion_replies r join public.discussion_threads t on t.id=r.thread_id
 join public.contributions c on t.contribution_id=c.id join public.books b on b.id=c.book_id
 where r.user_id=p_member and r.status='active' and c.status='active' and
 (r.root_reply_id is null or exists(select 1 from public.discussion_replies root where root.id=r.root_reply_id and root.status in ('active','withdrawn')))
 union all
 select 'events','e-'||m.id,m.title,m.body,m.created_at from public.book_room_posts m where m.member=p_member and m.kind='event'
 union all
 select distinct 'books','b-'||b.id,coalesce(b.title,b.slug),b.author,null::timestamptz
 from public.active_book_seals s join public.books b on b.id=s.book_id where s.user_id=p_member
$$;
create function public.suhuf_view(p_handle text)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('handle',p.handle,'name',p.display_name,'bio',p.bio,'theme',p.theme,
 'two',p.two_columns,'tabs',p.tabs,'items',coalesce((select jsonb_agg(to_jsonb(i) order by added desc nulls last,key)
 from public.suhuf_items(p.member) i where i.section=any(p.tabs) and not(i.key=any(p.hidden))),'[]'::jsonb))
 from public.suhuf_pages p where p.handle=p_handle and p.visible
$$;
revoke all on function public.suhuf_items(text),public.suhuf_view(text) from public,anon,authenticated;
grant execute on function public.suhuf_items(text),public.suhuf_view(text) to service_role;
