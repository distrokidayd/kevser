alter table public.publisher_applications add column if not exists website text,add column if not exists social_links text;
create table public.publisher_acceptances(
 application_id uuid primary key references public.publisher_applications(id),
 agreement_text text not null,
 audio_type text not null,
 audio_bytes bytea not null check(octet_length(audio_bytes) between 16 and 3145728),
 accepted_at timestamptz not null default now()
);
alter table public.publisher_acceptances enable row level security;
revoke all on public.publisher_acceptances from public,anon,authenticated;
grant select,insert on public.publisher_acceptances to service_role;
create function public.kevser_submit_publisher(member text,form jsonb,audio text,mime text)
returns text language plpgsql security invoker set search_path='' as $$
declare
 contract text;
 aid uuid;
begin
 perform 1 from public.profiles where id=member and is_publisher is not true
 and role is distinct from 'publisher' for update;
 if not found then return 'conflict'; end if;
 if exists(select 1 from public.publisher_applications where user_id=member and status in ('approved','pending')) then return 'conflict';end if;
 select value into contract from public.platform_settings where key='publisher_agreement' for share;
 if nullif(trim(contract),'') is null or contract is distinct from form->>'agreement' then return 'changed';end if;
 insert into public.publisher_applications(user_id,full_name,email,phone,website,social_links,experience,reason,status)
 values(member,form->>'fullName',form->>'email',form->>'phone',form->>'website',form->>'socialLinks',form->>'experience',form->>'reason','pending')
 returning id into aid;
 insert into public.publisher_acceptances(application_id,agreement_text,audio_type,audio_bytes)
 values(aid,contract,mime,decode(audio,'base64'));
 update public.profiles set publisher_status='pending' where id=member;
 return 'submitted';
end $$;
revoke all on function public.kevser_submit_publisher(text,jsonb,text,text) from public,anon,authenticated;
grant execute on function public.kevser_submit_publisher(text,jsonb,text,text) to service_role;
