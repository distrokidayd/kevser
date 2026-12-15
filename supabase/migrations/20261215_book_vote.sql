alter table public.contribution_votes
 drop constraint contribution_votes_value_check,
 add constraint contribution_votes_value_check check (value between -400 and 400 and value <> 0),
 add column factor integer not null default 1 check (factor in (1,4)),
 add column charged integer not null default 0 check (charged between 0 and 100),
 add column vote_day date;
revoke insert,update,delete on public.contribution_votes from public,anon,authenticated;

create table public.vote_allowances(
 member text primary key references public.profiles(id) on delete cascade,
 day date not null,
 positive integer not null check (positive between 0 and 100),
 negative integer not null check (negative between 0 and 100)
);
alter table public.vote_allowances enable row level security;
revoke all on public.vote_allowances from public,anon,authenticated;
grant select,insert,update on public.vote_allowances to service_role;

create function public.book_vote(p_member text,p_id uuid,p_value integer default null,p_expected jsonb default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
 work uuid;
 today date := (now() at time zone 'Europe/Istanbul')::date;
 previous integer := 0;
 paid integer := 0;
 plus integer := 100;
 minus integer := 100;
 weight integer := 1;
 debit integer;
 snapshot jsonb;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_member,102));
 select book_id into work from public.contributions where id=p_id and status='active' and type<>'translation' for share;
 if work is null or exists(select 1 from public.book_selection_entries where contribution_id=p_id)
 then raise exception using errcode='P1101',message='inactive'; end if;
 if exists(select 1 from public.active_book_seals where user_id=p_member and book_id=work for share) then weight:=4; end if;
 select positive,negative into plus,minus from public.vote_allowances where member=p_member and day=today;
 if not found then plus:=100; minus:=100; end if;
 select value/factor,case when vote_day=today then charged else 0 end into previous,paid
 from public.contribution_votes where user_id=p_member and contribution_id=p_id;
 if not found then previous:=0; paid:=0; end if;
 snapshot:=jsonb_build_object('positive',plus,'negative',minus,'previous',previous,'paid',paid,'factor',weight,'day',today);
 if p_value is null then return snapshot; end if;
 if p_expected is distinct from snapshot then raise exception using errcode='P1102',message='refresh'; end if;
 if p_value not between -100 and 100 or p_value=0 then raise exception using errcode='22023',message='invalid'; end if;
 if previous>0 then plus:=plus+paid; else minus:=minus+paid; end if;
 debit:=abs(p_value);
 if sign(previous)=sign(p_value) then debit:=greatest(0,debit-abs(previous)+paid); end if;
 if p_value>0 then plus:=plus-debit; else minus:=minus-debit; end if;
 if least(plus,minus)<0 then raise exception using errcode='P1103',message='insufficient'; end if;
 insert into public.vote_allowances(member,day,positive,negative) values(p_member,today,plus,minus)
 on conflict(member) do update set day=excluded.day,positive=excluded.positive,negative=excluded.negative;
 insert into public.contribution_votes(contribution_id,user_id,value,factor,charged,vote_day)
 values(p_id,p_member,p_value*weight,weight,debit,today)
 on conflict(contribution_id,user_id) do update set value=excluded.value,factor=excluded.factor,charged=excluded.charged,vote_day=excluded.vote_day;
 return jsonb_build_object('positive',plus,'negative',minus,'score',p_value*weight);
end $$;
revoke all on function public.book_vote(text,uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function public.book_vote(text,uuid,integer,jsonb) to service_role;
