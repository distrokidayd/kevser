insert into storage.buckets(id,name,public) values ('kevser-contributions','kevser-contributions',false);

-- Called only by a trusted server after checking a private object and computing its SHA-256.
create table public.contribution_media(
 contribution_id uuid primary key references public.contributions(id),
 member_id text not null references public.profiles(id),
 book_id uuid not null references public.books(id),
 edition_id text not null references public.classic_editions(id),
 object_id uuid unique not null,
 digest text not null check(digest ~ '^[a-f0-9]{64}$'),
 kind text not null check(kind in ('video','audio','image')),
 description text not null default '',
 unique(member_id,book_id,digest)
);
alter table public.contribution_media enable row level security;
revoke all on public.contribution_media from public,anon,authenticated;
grant select,insert on public.contribution_media to service_role;

create function public.register_media_entry(p_member text,p_edition text,p_object uuid,p_digest text,
 p_kind text,p_content text,p_description text default '')
returns uuid language plpgsql security invoker set search_path='' as $$
declare work uuid; entry uuid; start_day timestamp;
begin
 if p_object is null or p_digest is null or p_digest !~ '^[a-f0-9]{64}$'
 or p_kind is null or p_kind not in ('video','audio','image')
 or coalesce(length(trim(p_content)),0) not between 1 and 5000 or length(p_description)>60000
 then raise exception using errcode='22023',message='invalid media'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_member,101));
 select e.book_id into work from public.classic_editions e
 join public.active_book_seals s on s.book_id=e.book_id
 where e.id=p_edition and s.user_id=p_member limit 1 for share of s,e;
 if work is null then raise exception using errcode='P1001',message='seal required'; end if;
 select contribution_id into entry from public.contribution_media
 where member_id=p_member and book_id=work and digest=p_digest;
 if found then return entry; end if;
 start_day:=date_trunc('day',now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul' at time zone 'UTC';
 if (select count(*) from public.contributions where user_id=p_member and created_at>=start_day)>=3
 then raise exception using errcode='P1002',message='daily limit'; end if;
 insert into public.contributions(user_id,book_id,content,type,source_language)
 values(p_member,work,trim(p_content),p_kind,'auto') returning id into entry;
 insert into public.contribution_media(contribution_id,member_id,book_id,edition_id,object_id,digest,kind,description)
 values(entry,p_member,work,p_edition,p_object,p_digest,p_kind,coalesce(p_description,''));
 return entry;
end $$;
revoke all on function public.register_media_entry(text,text,uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function public.register_media_entry(text,text,uuid,text,text,text,text) to service_role;
