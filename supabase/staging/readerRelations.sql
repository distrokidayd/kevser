-- Apply in an isolated preview before enabling KEVSER_READER_RELATIONS.
create table public.reader_follows(
 member_id text not null references public.profiles(id) on delete cascade,
 target_kind text not null check(target_kind in ('member','author')),
 target_id text not null check(length(target_id) between 1 and 256),
 created_at timestamptz not null default now(),
 primary key(member_id,target_kind,target_id),
 check(target_kind <> 'member' or member_id<>target_id)
);
create index reader_followers on public.reader_follows(target_kind,target_id);
create table public.reader_connections(
 sender text not null references public.profiles(id) on delete cascade,
 recipient text not null references public.profiles(id) on delete cascade,
 accepted boolean not null default false,
 created_at timestamptz not null default now(),
 check(sender<>recipient)
);
create unique index reader_pair on public.reader_connections(least(sender,recipient),greatest(sender,recipient));
alter table public.reader_follows enable row level security;
alter table public.reader_connections enable row level security;
revoke all on public.reader_follows,public.reader_connections from public,anon,authenticated;
grant select,insert,update,delete on public.reader_follows,public.reader_connections to service_role;
create function public.reader_relationship(actor text,kind text,target text,operation text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare relation text; following boolean;
begin
 if kind not in ('member','author') or actor is null or target is null or
 not exists(select 1 from public.profiles where id=actor) or
 (kind='member' and (actor=target or not exists(select 1 from public.profiles where id=target))) or
 (kind='author' and not exists(select 1 from public.books where author=target))
 then raise exception 'invalid target'; end if;
 if operation='follow' then
  insert into public.reader_follows(member_id,target_kind,target_id) values(actor,kind,target) on conflict do nothing;
 elsif operation='unfollow' then
  delete from public.reader_follows where member_id=actor and target_kind=kind and target_id=target;
 elsif kind='member' and operation='request' then
  insert into public.reader_connections(sender,recipient) values(actor,target) on conflict do nothing;
 elsif kind='member' and operation='accept' then
  update public.reader_connections set accepted=true where sender=target and recipient=actor and not accepted;
 elsif kind='member' and operation='cancel' then
  delete from public.reader_connections where sender=actor and recipient=target and not accepted;
 elsif kind='member' and operation='decline' then
  delete from public.reader_connections where sender=target and recipient=actor and not accepted;
 elsif operation is distinct from 'read' then raise exception 'invalid operation'; end if;
 if kind='member' then
 select case when accepted then 'friend' when sender=actor then 'sent' else 'received' end into relation
 from public.reader_connections where (sender=actor and recipient=target) or (recipient=actor and sender=target);
 end if;
 select exists(select 1 from public.reader_follows where member_id=actor and target_kind=kind and target_id=target) into following;
 return jsonb_build_object('following',following,'relation',coalesce(relation,'none'));
end $$;
revoke all on function public.reader_relationship(text,text,text,text) from public,anon,authenticated;
grant execute on function public.reader_relationship(text,text,text,text) to service_role;