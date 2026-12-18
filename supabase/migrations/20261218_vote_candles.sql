-- Run as one transaction. Existing totals are opening balances, never fake history.
begin;
create table public.contribution_score_totals(
 contribution_id uuid primary key references public.contributions(id) on delete cascade,
 net bigint not null
);
create table public.contribution_score_days(
 contribution_id uuid references public.contributions(id) on delete cascade,
 day date not null,
 opening bigint not null, high bigint not null, low bigint not null, closing bigint not null,
 primary key(contribution_id,day),
 check(low<=least(opening,closing) and high>=greatest(opening,closing))
);
alter table public.contribution_score_totals enable row level security;
alter table public.contribution_score_days enable row level security;
revoke all on public.contribution_score_totals,public.contribution_score_days from public,anon,authenticated;
grant select,insert,update on public.contribution_score_totals,public.contribution_score_days to service_role;

create function public.record_vote_candle()
returns trigger language plpgsql security invoker set search_path='' as $$
declare
 target uuid:=coalesce(new.contribution_id,old.contribution_id);
 delta bigint:=coalesce(new.value,0)-coalesce(old.value,0);
 finish bigint;
begin
 if tg_op='UPDATE' and old.contribution_id<>new.contribution_id then
   raise exception 'vote target cannot change';
 end if;
 if delta=0 then return null; end if;
 if tg_op='DELETE' and not exists(select 1 from public.contributions where id=target) then return null; end if;
 -- This upsert serializes simultaneous voters on the same contribution.
 insert into public.contribution_score_totals as totals(contribution_id,net)
 values(target,delta)
 on conflict(contribution_id) do update set net=totals.net+excluded.net
 returning net into finish;
 insert into public.contribution_score_days as days(contribution_id,day,opening,high,low,closing)
 values(target,(clock_timestamp() at time zone 'Europe/Istanbul')::date,
   finish-delta,greatest(finish-delta,finish),least(finish-delta,finish),finish)
 on conflict(contribution_id,day) do update set
   high=greatest(days.high,excluded.high),low=least(days.low,excluded.low),closing=excluded.closing;
 return null;
end $$;
revoke all on function public.record_vote_candle() from public,anon,authenticated;
lock table public.contribution_votes in share row exclusive mode;
insert into public.contribution_score_totals(contribution_id,net)
 select contribution_id,sum(value) from public.contribution_votes group by contribution_id;
create trigger record_vote_candle after insert or update or delete on public.contribution_votes
 for each row execute function public.record_vote_candle();
commit;
