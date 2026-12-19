-- Preserve the review trail and published editions. Only active items can be withdrawn.
alter table public.discussion_replies drop constraint discussion_replies_status_check;
alter table public.discussion_replies add constraint discussion_replies_status_check
 check(status in ('active','suspended','withdrawn'));

create function public.withdraw_reader_item(p_member text,p_main uuid,p_reply uuid,p_confirm boolean)
returns boolean language plpgsql security invoker set search_path='' as $$
declare owner_id text; work_name text; topic uuid;
begin
 if p_confirm is not true or nullif(trim(p_member),'') is null then
   raise exception using errcode='22023',message='confirmation required';
 end if;
 select c.user_id,coalesce(b.title,b.slug) into owner_id,work_name
 from public.contributions c join public.books b on b.id=c.book_id
 where c.id=p_main and c.status='active' and c.type<>'translation' for update of c;
 if not found or exists(select 1 from public.book_selection_entries where contribution_id=p_main) then
   raise exception using errcode='P1001',message='unavailable';
 end if;
 select id into topic from public.discussion_threads where contribution_id=p_main;
 if p_reply is not null then
   update public.discussion_replies set status='withdrawn',author_nomination=false,author_revision=author_revision+1
   where id=p_reply and thread_id=topic and user_id=p_member and status='active';
   if not found then raise exception using errcode='P1001',message='unavailable'; end if;
   return true;
 end if;
 if owner_id is distinct from p_member then raise exception using errcode='P1001',message='unavailable'; end if;
 update public.contributions set status='withdrawn' where id=p_main;
 with removed as (
   update public.discussion_replies set status='withdrawn',author_nomination=false,author_revision=author_revision+1
   where thread_id=topic and status<>'withdrawn' returning user_id
 )
 insert into public.user_notifications(user_id,title,message,type,is_read)
 select user_id,'Bağlı yanıtlar silindi',
   coalesce((select nullif(username,'') from public.profiles where id=p_member),'Katkı sahibi')||
   ' adlı üye '||work_name||' için yazdığı katkıyı sildi. Bu katkıya bağlı '||count(*)||' yanıtınız silindi.',
   'withdrawn:'||p_main::text,false
 from removed where user_id<>p_member group by user_id;
 return true;
end $$;
revoke all on function public.withdraw_reader_item(text,uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.withdraw_reader_item(text,uuid,uuid,boolean) to service_role;

-- The remaining messages retain their own votes even if the first reply was withdrawn.
create or replace function public.qualified_entries(p_slug text)
returns table(id uuid,score bigint,created_at timestamp,content text)
language sql stable security invoker set search_path='' as $$
 select w.* from public.waiting_book_entries(p_slug) w
 cross join public.selection_policy p
 where w.score>=p.minimum_main or w.score+coalesce((
   select sum(r.score) from public.discussion_threads t
   join public.discussion_replies r on r.thread_id=t.id
   where t.contribution_id=w.id and r.status='active' and (r.root_reply_id is null or exists(
    select 1 from public.discussion_replies root where root.id=r.root_reply_id and root.status in ('active','withdrawn')))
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
    select 1 from public.discussion_replies root where root.id=r.root_reply_id and root.status in ('active','withdrawn'))) and c.status='active' and c.type<>'translation'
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
