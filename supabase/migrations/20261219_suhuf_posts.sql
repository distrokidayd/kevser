create table public.suhuf_posts(
 id uuid primary key default gen_random_uuid(),
 member text not null references public.suhuf_pages(member),
 kind text not null check(kind in ('note','article','quote')),
 title text not null default '',
 body text not null check(nullif(trim(body),'') is not null),
 source text not null default '',
 pinned boolean not null default false,
 published boolean not null default false,
 revision integer not null default 1,
 created_at timestamptz not null default now(),
 check(kind<>'quote' or nullif(trim(source),'') is not null),
 check(kind<>'article' or nullif(trim(title),'') is not null)
);
create index suhuf_posts_order on public.suhuf_posts(member,pinned desc,created_at desc);
alter table public.suhuf_posts enable row level security;
revoke all on public.suhuf_posts from public,anon,authenticated;
grant select,insert,update on public.suhuf_posts to service_role;

create function public.suhuf_post_list(p_member text,p_owner boolean)
returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('key','p-'||s.id,'section','posts','kind',s.kind,
   'title',s.title,'body',s.body,'source',s.source,'added',s.created_at,'pinned',s.pinned,
   'published',s.published,'revision',s.revision) order by s.pinned desc,s.created_at desc,s.id),'[]'::jsonb)
 from public.suhuf_posts s join public.suhuf_pages p on p.member=s.member
 where s.member=p_member and (p_owner or (p.visible and 'posts'=any(p.tabs) and s.published
 and not(('p-'||s.id::text)=any(p.hidden))))
$$;
revoke all on function public.suhuf_post_list(text,boolean) from public,anon,authenticated;
grant execute on function public.suhuf_post_list(text,boolean) to service_role;

create or replace function public.suhuf_view(p_handle text)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('handle',p.handle,'name',p.display_name,'bio',p.bio,'font',p.font,'motion',p.motion,'tint',p.tint,'revision',p.revision,
 'cover',p.cover is not null,'avatar',p.avatar is not null,'wallpaper',p.wallpaper is not null,'theme',p.theme,
 'two',p.two_columns,'tabs',p.tabs,'items',public.suhuf_post_list(p.member,false)||coalesce((select jsonb_agg(to_jsonb(i) order by added desc nulls last,key)
 from public.suhuf_items(p.member) i where i.section=any(p.tabs) and not(i.key=any(p.hidden))),'[]'::jsonb))
 from public.suhuf_pages p where p.handle=p_handle and p.visible
$$;
