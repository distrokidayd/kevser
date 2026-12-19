alter table public.suhuf_pages drop constraint suhuf_pages_tabs_check;
alter table public.suhuf_pages add constraint suhuf_pages_tabs_check check(tabs <@ array['posts','comments','answers','printed','translations','events','books','works','x','youtube','facebook','reddit']);
create table public.suhuf_sources(
 member text references public.suhuf_pages(member),network text check(network in ('x','youtube','facebook','reddit')),
 mode text not null default 'draft' check(mode in ('only','both','draft')),
 secret_hash text unique check(secret_hash ~ '^[a-f0-9]{64}$'),
 primary key(member,network)
);
create table public.suhuf_imports(
 id uuid primary key default gen_random_uuid(),member text not null,network text not null,
 external_id text not null check(length(external_id) between 1 and 512),link text not null check(link like 'https://%'),
 title text not null,body text not null,added timestamptz default now(),
 placement text not null check(placement in ('only','both','draft','removed')),
 unique(member,network,external_id),foreign key(member,network) references public.suhuf_sources(member,network)
);
alter table public.suhuf_sources enable row level security;
alter table public.suhuf_imports enable row level security;
revoke all on public.suhuf_sources,public.suhuf_imports from public,anon,authenticated;
grant select,insert,update on public.suhuf_sources,public.suhuf_imports to service_role;
create index imported_recent on public.suhuf_imports(member,network,added desc);

create function public.receive_suhuf(p_hash text,p_network text,p_external text,p_link text,p_title text,p_body text,p_public boolean)
returns boolean language plpgsql security invoker set search_path='' as $$
declare src public.suhuf_sources;
begin
 select * into src from public.suhuf_sources where secret_hash=p_hash and network=p_network for update;
 if not found then raise exception using errcode='P1601',message='unavailable'; end if;
 if exists(select 1 from public.suhuf_imports where member=src.member and network=p_network and external_id=p_external) then return false;end if;
 if (select count(*) from public.suhuf_imports where member=src.member and network=p_network and added>now()-interval '1 minute')>=20 then
   raise exception using errcode='P1602',message='rate limit';
 end if;
 insert into public.suhuf_imports(member,network,external_id,link,title,body,placement)
 values(src.member,p_network,p_external,p_link,p_title,p_body,case when p_public is true then src.mode else 'draft' end);
 return true;
end $$;
create function public.suhuf_import_list(p_member text,p_owner boolean)
returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('key','i-'||s.id,'section',v.section,'network',s.network,
 'title',s.title,'body',s.body,'link',s.link,'added',s.added,'placement',s.placement,'published',s.placement<>'draft') order by s.added desc),'[]'::jsonb)
 from public.suhuf_imports s join public.suhuf_pages p on p.member=s.member
 cross join lateral (select s.network as section union all select 'posts' where s.placement='both' and s.network=any(p.tabs)) v
 where s.member=p_member and s.placement<>'removed' and (p_owner or
 (p.visible and s.placement<>'draft' and v.section=any(p.tabs) and s.network=any(p.tabs) and not(('i-'||s.id)=any(p.hidden))))
$$;
revoke all on function public.receive_suhuf(text,text,text,text,text,text,boolean),public.suhuf_import_list(text,boolean) from public,anon,authenticated;
grant execute on function public.receive_suhuf(text,text,text,text,text,text,boolean),public.suhuf_import_list(text,boolean) to service_role;
create or replace function public.suhuf_view(p_handle text)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('handle',p.handle,'name',p.display_name,'bio',p.bio,'font',p.font,'motion',p.motion,'tint',p.tint,'revision',p.revision,
 'cover',p.cover is not null,'avatar',p.avatar is not null,'wallpaper',p.wallpaper is not null,'theme',p.theme,
 'two',p.two_columns,'tabs',p.tabs,'items',public.suhuf_import_list(p.member,false)||public.suhuf_post_list(p.member,false)||coalesce((select jsonb_agg(to_jsonb(i) order by added desc nulls last,key)
 from public.suhuf_items(p.member) i where i.section=any(p.tabs) and not(i.key=any(p.hidden))),'[]'::jsonb))
 from public.suhuf_pages p where p.handle=p_handle and p.visible
$$;
