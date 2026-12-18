-- Requires book_vote, active_book_seals and publisher_review.
alter table public.discussion_replies add column score bigint not null default 0;
create table public.reply_votes(
 reply_id uuid references public.discussion_replies(id) on delete cascade,
 user_id text references public.profiles(id) on delete cascade,
 value integer not null check(value between -400 and 400 and value<>0),
 factor integer not null check(factor in (1,4)),
 charged integer not null check(charged between 0 and 100),
 vote_day date not null,
 primary key(reply_id,user_id)
);
alter table public.reply_votes enable row level security;
revoke all on public.reply_votes from public,anon,authenticated;
grant select,insert,update on public.reply_votes to service_role;

create function public.adjust_reply_score()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='DELETE' then
   update public.discussion_replies set score=score-old.value where id=old.reply_id;
 else
   update public.discussion_replies set score=score+new.value-coalesce(old.value,0) where id=new.reply_id;
 end if;
 return null;
end $$;
revoke all on function public.adjust_reply_score() from public,anon,authenticated;
create trigger adjust_reply_score after insert or update or delete on public.reply_votes
 for each row execute function public.adjust_reply_score();

-- Share the member lock, allowances and refund rules with book_vote.
create function public.reply_vote(p_member text,p_id uuid,p_value integer default null,p_expected jsonb default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
 work uuid;
 parent_id uuid;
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
 select c.book_id,c.id into work,parent_id
 from public.discussion_replies r
 join public.discussion_threads t on t.id=r.thread_id
 join public.contributions c on c.id=t.contribution_id
 where r.id=p_id and r.status='active' and c.status='active' and c.type<>'translation'
 for update of r for share of c,t;
 if work is null or exists(select 1 from public.book_selection_entries where contribution_id=parent_id)
 then raise exception using errcode='P1101',message='inactive'; end if;
 if exists(select 1 from public.active_book_seals where user_id=p_member and book_id=work for share) then weight:=4; end if;
 select positive,negative into plus,minus from public.vote_allowances where member=p_member and day=today;
 if not found then plus:=100; minus:=100; end if;
 select value/factor,case when vote_day=today then charged else 0 end into previous,paid
 from public.reply_votes where user_id=p_member and reply_id=p_id;
 if not found then previous:=0; paid:=0; end if;
 snapshot:=jsonb_build_object('reply',p_id,'positive',plus,'negative',minus,'previous',previous,'paid',paid,'factor',weight,'day',today);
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
 insert into public.reply_votes(reply_id,user_id,value,factor,charged,vote_day)
 values(p_id,p_member,p_value*weight,weight,debit,today)
 on conflict(reply_id,user_id) do update set value=excluded.value,factor=excluded.factor,charged=excluded.charged,vote_day=excluded.vote_day;
 return jsonb_build_object('positive',plus,'negative',minus,'score',p_value*weight);
end $$;
revoke all on function public.reply_vote(text,uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function public.reply_vote(text,uuid,integer,jsonb) to service_role;
