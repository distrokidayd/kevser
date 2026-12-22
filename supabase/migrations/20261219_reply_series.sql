-- A continuation always refers to the first reply, never to another continuation.
alter table public.discussion_replies add column root_reply_id uuid references public.discussion_replies(id);
create index reply_series_order on public.discussion_replies(root_reply_id,created_at,id) where root_reply_id is not null;

create or replace function public.join_book_discussion(p_member text,p_contribution uuid,p_thread uuid,p_content text,p_request uuid)
returns uuid language plpgsql security invoker set search_path='' as $$
declare target uuid; topic uuid; answer uuid;
begin
 if (p_contribution is null)=(p_thread is null) then raise exception using errcode='22023',message='invalid target'; end if;
 target:=p_contribution;
 if p_thread is not null then
   select contribution_id into target from public.discussion_threads where id=p_thread for share;
 end if;
 perform 1 from public.contributions c join public.profiles m on m.id=p_member
 where c.id=target and c.status='active' and c.type<>'translation'
 and not exists(select 1 from public.book_selection_entries e where e.contribution_id=c.id)
 for share of c,m;
 if not found then raise exception using errcode='P1001',message='unavailable'; end if;
 insert into public.discussion_threads(contribution_id,started_by) values(target,p_member)
 on conflict(contribution_id) do nothing;
 select id into strict topic from public.discussion_threads where contribution_id=target;
 if p_content is not null then
  if length(trim(p_content))=0 then raise exception using errcode='22023',message='invalid content'; end if;
  insert into public.discussion_replies(thread_id,user_id,content,request_id)
  values(topic,p_member,trim(p_content),p_request)
  on conflict(user_id,request_id) do nothing returning id into answer;
  if answer is null and not exists(select 1 from public.discussion_replies where user_id=p_member and request_id=p_request and thread_id=topic and root_reply_id is null and content=trim(p_content)) then
    raise exception using errcode='22023',message='request mismatch';
  end if;
 end if;
 return topic;
end $$;

create function public.continue_reply(p_member text,p_contribution uuid,p_root uuid,p_content text,p_request uuid)
returns uuid language plpgsql security invoker set search_path='' as $$
declare topic uuid; first_author text; main_author text; answer uuid;
begin
 if nullif(trim(p_content),'') is null or p_request is null then
   raise exception using errcode='22023',message='invalid continuation';
 end if;
 select t.id,r.user_id,c.user_id into topic,first_author,main_author
 from public.discussion_replies r join public.discussion_threads t on t.id=r.thread_id
 join public.contributions c on c.id=t.contribution_id
 join public.profiles m on m.id=p_member
 where r.id=p_root and r.root_reply_id is null and r.status='active'
 and c.id=p_contribution and c.status='active' and c.type<>'translation'
 and not exists(select 1 from public.book_selection_entries e where e.contribution_id=c.id)
 for share of c,t,r,m;
 if not found then raise exception using errcode='P1001',message='unavailable'; end if;
 if p_member is distinct from first_author and p_member is distinct from main_author then
   raise exception using errcode='P1003',message='participants only';
 end if;
 insert into public.discussion_replies(thread_id,root_reply_id,user_id,content,request_id)
 values(topic,p_root,p_member,trim(p_content),p_request)
 on conflict(user_id,request_id) do nothing returning id into answer;
 if answer is null and not exists(select 1 from public.discussion_replies where user_id=p_member
  and request_id=p_request and thread_id=topic and root_reply_id=p_root and content=trim(p_content)) then
   raise exception using errcode='22023',message='request mismatch';
 end if;
 return topic;
end $$;
revoke all on function public.continue_reply(text,uuid,uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.continue_reply(text,uuid,uuid,text,uuid) to service_role;

create or replace function public.qualified_entries(p_slug text)
returns table(id uuid,score bigint,created_at timestamp,content text)
language sql stable security invoker set search_path='' as $$
 select w.* from public.waiting_book_entries(p_slug) w
 cross join public.selection_policy p
 where w.score>=p.minimum_main or w.score+coalesce((
   select sum(r.score) from public.discussion_threads t
   join public.discussion_replies r on r.thread_id=t.id
   where t.contribution_id=w.id and r.status='active' and (r.root_reply_id is null or exists(
    select 1 from public.discussion_replies root where root.id=r.root_reply_id and root.status='active'))
 ),0)>=p.minimum_overall
$$;
create or replace function public.reply_vote(p_member text,p_id uuid,p_value integer default null,p_expected jsonb default null)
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
 where r.id=p_id and r.status='active' and (r.root_reply_id is null or exists(
    select 1 from public.discussion_replies root where root.id=r.root_reply_id and root.status='active')) and c.status='active' and c.type<>'translation'
 for update of r for share of c,t;
 if work is null or exists(select 1 from public.book_selection_entries where contribution_id=parent_id)
 then raise exception using errcode='P1101',message='inactive'; end if;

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
