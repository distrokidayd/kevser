create table public.book_room_posts(
 id uuid primary key default gen_random_uuid(),
 book_id uuid not null references public.books(id),
 member text not null references public.profiles(id),
 kind text not null check(kind in ('chat','event','answer')),
 event_id uuid references public.book_room_posts(id),
 body text not null check(length(trim(body))>0),
 title text,venue text,starts_at timestamptz,link text,
 created_at timestamptz not null default now(),
 check((kind='answer')=(event_id is not null)),
 check(kind<>'event' or nullif(trim(title),'') is not null),
 check(link is null or link ~ '^https://[^[:space:]]+$')
);
create index room_latest on public.book_room_posts(book_id,kind,event_id,created_at desc);
alter table public.book_room_posts enable row level security;
revoke all on public.book_room_posts from public,anon,authenticated;
grant select,insert on public.book_room_posts to service_role;

create function public.reader_profile_score(p_member text)
returns bigint language sql stable security invoker set search_path='' as $$
 select coalesce((select sum(v.value) from public.contribution_votes v
   join public.contributions c on c.id=v.contribution_id
   where c.user_id=p_member and c.status='active' and c.type<>'translation'),0)
 +coalesce((select sum(r.score) from public.discussion_replies r
   join public.discussion_threads t on t.id=r.thread_id join public.contributions c on c.id=t.contribution_id
   where r.user_id=p_member and r.status='active' and c.status='active' and
   (r.root_reply_id is null or exists(select 1 from public.discussion_replies rr where rr.id=r.root_reply_id and rr.status in ('active','withdrawn')))),0)
$$;

create function public.post_to_room(p_member text,p_slug text,p_kind text,p_body text,
 p_event uuid default null,p_title text default null,p_venue text default null,p_start timestamptz default null,p_link text default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare work uuid; msg uuid;
begin
 select b.id into work from public.books b join public.profiles p on p.id=p_member where b.slug=p_slug;
 if not found then raise exception using errcode='P1401',message='missing member or book'; end if;
 if p_kind='event' and public.reader_profile_score(p_member)<400 then
   raise exception using errcode='P1402',message='insufficient profile score';
 end if;
 if p_kind='answer' and not exists(select 1 from public.book_room_posts where id=p_event and kind='event' and book_id=work)
 then raise exception using errcode='P1403',message='invalid event'; end if;
 insert into public.book_room_posts(book_id,member,kind,body,event_id,title,venue,starts_at,link)
 values(work,p_member,p_kind,trim(p_body),p_event,p_title,p_venue,p_start,p_link) returning id into msg;
 return msg;
end $$;

create function public.room_feed(p_member text,p_slug text,p_kind text,p_event uuid default null)
returns jsonb language sql stable security invoker set search_path='' as $$
 with viewer as (select exists(select 1 from public.profiles where id=p_member) as signed),
 messages as (
 select m.id,m.body,m.title,m.venue,m.starts_at,m.link,m.created_at,
 case when v.signed then m.member end as member,
 case when v.signed then coalesce(nullif(p.username,''),'Okur') else '***' end as name,
 (select count(*) from public.book_room_posts a where a.event_id=m.id and a.book_id=m.book_id and a.kind='answer') as replies
 from public.book_room_posts m join public.books b on b.id=m.book_id join public.profiles p on p.id=m.member
 cross join viewer v where b.slug=p_slug and m.kind=p_kind and m.event_id is not distinct from p_event
 order by m.created_at desc,m.id desc limit 50)
 select jsonb_build_object('signed',signed,'score',case when signed then public.reader_profile_score(p_member) end,
 'items',coalesce((select jsonb_agg(messages order by created_at desc,id desc) from messages),'[]'::jsonb)) from viewer
$$;
revoke all on function public.reader_profile_score(text),public.post_to_room(text,text,text,text,uuid,text,text,timestamptz,text),public.room_feed(text,text,text,uuid) from public,anon,authenticated;
grant execute on function public.reader_profile_score(text),public.post_to_room(text,text,text,text,uuid,text,text,timestamptz,text),public.room_feed(text,text,text,uuid) to service_role;
