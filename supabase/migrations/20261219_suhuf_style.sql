alter table public.suhuf_pages
 add column font text not null default 'serif' check(font in ('serif','sans','mono')),
 add column motion boolean not null default false,
 add column tint text check(tint ~ '^#[0-9a-fA-F]{6}$'),
 add column cover uuid,add column avatar uuid,add column wallpaper uuid;

create or replace function public.suhuf_view(p_handle text)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('handle',p.handle,'name',p.display_name,'bio',p.bio,'font',p.font,'motion',p.motion,'tint',p.tint,'revision',p.revision,
 'cover',p.cover is not null,'avatar',p.avatar is not null,'wallpaper',p.wallpaper is not null,'theme',p.theme,
 'two',p.two_columns,'tabs',p.tabs,'items',coalesce((select jsonb_agg(to_jsonb(i) order by added desc nulls last,key)
 from public.suhuf_items(p.member) i where i.section=any(p.tabs) and not(i.key=any(p.hidden))),'[]'::jsonb))
 from public.suhuf_pages p where p.handle=p_handle and p.visible
$$;
