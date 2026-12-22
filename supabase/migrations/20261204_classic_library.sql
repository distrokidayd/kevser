insert into storage.buckets(id,name,public) values ('classic-files','classic-files',false) on conflict(id) do nothing;
create table public.classic_editions (
  id text primary key,
  work_id text not null,
  language text not null,
  is_original boolean not null,
  price_kurus integer not null default 0 check (price_kurus >= 0),
  source_kind text not null check(source_kind in ('catalog','external','private')),
  source_ref text not null,
  unique(work_id,language),
  check (price_kurus = 0 or (not is_original and source_kind = 'private'))
);
create table public.classic_library (
  member_id text not null,
  edition_id text not null references public.classic_editions(id),
  status text not null check(status in ('owned','pending')),
  receipt text unique,
  added_at timestamptz not null default now(),
  primary key(member_id,edition_id)
);
alter table public.classic_editions enable row level security;
alter table public.classic_library enable row level security;
revoke all on public.classic_editions,public.classic_library from public,anon,authenticated;
grant select,insert,update on public.classic_editions,public.classic_library to service_role;

create function public.add_classic_edition(member text, edition text)
returns text language plpgsql security invoker set search_path='' as $$
declare price integer; result text;
begin
 select price_kurus into strict price from public.classic_editions where id=edition for share;
 insert into public.classic_library(member_id,edition_id,status)
 values(member,edition,case when price=0 then 'owned' else 'pending' end)
 on conflict(member_id,edition_id) do update set status=case
 when excluded.status='owned' then 'owned' else classic_library.status end
 returning status into result;
 return result;
end $$;

-- Invoked only by a future trusted payment integration after provider verification.
create function public.settle_classic_edition(member text, edition text, payment_receipt text)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if nullif(trim(payment_receipt),'') is null then raise exception 'receipt required'; end if;
 update public.classic_library set status='owned',receipt=payment_receipt
 where member_id=member and edition_id=edition and
 (status='pending' or receipt=payment_receipt);
 if not found then raise exception 'pending edition required'; end if;
end $$;
revoke all on function public.add_classic_edition(text,text),public.settle_classic_edition(text,text,text) from public,anon,authenticated;
grant execute on function public.add_classic_edition(text,text),public.settle_classic_edition(text,text,text) to service_role;

insert into public.classic_editions(id,work_id,language,is_original,source_kind,source_ref) values
('246-en','246','en',false,'catalog','246'),
('45159-en','45159','en',false,'catalog','45159'),
('45158-en','45158','en',false,'catalog','45158'),
('13060-en','13060','en',false,'catalog','13060'),
('128-en','128','en',false,'catalog','128'),
('16949-en','16949','en',true,'catalog','16949'),
('1497-en','1497','en',false,'catalog','1497'),
('1656-en','1656','en',false,'catalog','1656'),
('1657-en','1657','en',false,'catalog','1657'),
('1658-en','1658','en',false,'catalog','1658'),
('1600-en','1600','en',false,'catalog','1600'),
('1642-en','1642','en',false,'catalog','1642'),
('1974-en','1974','en',false,'catalog','1974'),
('8438-en','8438','en',false,'catalog','8438'),
('2412-en','2412','en',false,'catalog','2412'),
('2680-en','2680','en',false,'catalog','2680'),
('45109-en','45109','en',false,'catalog','45109'),
('1000-it','1000','it',true,'catalog','1000'),
('1232-en','1232','en',false,'catalog','1232'),
('871-en','871','en',false,'catalog','871'),
('1497-grc','1497','grc',true,'external','https://scaife.perseus.org/reader/urn:cts:greekLit:tlg0059.tlg030.perseus-grc2:1/'),
('246-fa','246','fa',true,'external','https://ganjoor.net/khayyam/robaee');
