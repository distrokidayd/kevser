alter table public.discussion_replies add column status text not null default 'active' check(status in ('active','suspended'));
revoke select on public.discussion_replies from public,anon,authenticated;
grant select,update on public.discussion_replies to service_role;
create function public.review_contribution_report(p_member text,p_report uuid,p_decision text)
returns text language plpgsql security invoker set search_path='' as $$
declare
  r public.reports%rowtype;
  votes jsonb;
  approvals int;
  rejections int;
  outcome text := 'pending';
  voted_at timestamptz;
begin
  if p_decision is null or p_decision not in ('approve','reject') then
    raise exception using errcode='P1300',message='decision';
  end if;
  perform 1 from public.profiles where id=p_member and is_publisher is true for share;
  if not found then raise exception using errcode='P1301',message='publisher'; end if;
  select * into r from public.reports where id=p_report for update;
  if not found or num_nonnulls(r.contribution_id,r.reply_id)<>1
    or r.admin_decided_at is not null or r.admin_decision is not null then
    raise exception using errcode='P1302',message='closed';
  end if;
  if r.reply_id is not null then
    perform 1 from public.discussion_replies where id=r.reply_id and status='active' for update;
  else
    perform 1 from public.contributions where id=r.contribution_id and status='active' for update;
  end if;
  if not found then raise exception using errcode='P1302',message='inactive'; end if;
  votes:=coalesce(r.publisher_votes,'[]'::jsonb);
  if exists(select 1 from jsonb_array_elements(votes) v where v->>'userId'=p_member) then
    raise exception using errcode='P1303',message='duplicate';
  end if;
  select count(*) filter(where decision='approve'),count(*) filter(where decision='reject')
    into approvals,rejections from (
      select distinct on (v->>'userId') v->>'decision' as decision
      from jsonb_array_elements(votes) with ordinality as t(v,n)
      where nullif(v->>'userId','') is not null and v->>'decision' in ('approve','reject')
      order by v->>'userId',n
    ) previous;
  if approvals>=2 or rejections>=2 then raise exception using errcode='P1302',message='closed'; end if;
  voted_at:=clock_timestamp();
  update public.reports set publisher_votes=votes||jsonb_build_array(jsonb_build_object(
    'userId',p_member,'decision',p_decision,'votedAt',voted_at)) where id=p_report;
  if p_decision='approve' and approvals=1 then
    if r.reply_id is not null then
      update public.discussion_replies set status='suspended' where id=r.reply_id;
      insert into public.user_notifications(user_id,title,message,type,is_read)
      select d.user_id,'Yanıtınız askıya alındı · '||coalesce(b.title,'Kevser'),
        'İki yayıncı şikâyeti onayladı. Tartışma alanından itiraz edebilirsiniz. Son başvuru '||
        to_char((voted_at+interval '24 hours') at time zone 'Europe/Istanbul','DD.MM.YYYY HH24:MI:SS')||
        ' (Türkiye saati).','moderation',false
      from public.discussion_replies d left join public.discussion_threads t on t.id=d.thread_id
      left join public.contributions c on c.id=t.contribution_id left join public.books b on b.id=c.book_id
      where d.id=r.reply_id and d.user_id is not null;
      return 'suspended';
    end if;
    update public.contributions set status='suspended' where id=r.contribution_id;
    insert into public.user_notifications(user_id,title,message,type,is_read)
    select c.user_id,'Katkınız askıya alındı · '||coalesce(b.title,'Kevser'),
      'İki yayıncı şikâyeti onayladı. Kitabın Katkılar bölümünden 24 saat içinde itiraz edebilirsiniz. Son başvuru '||
      to_char((voted_at+interval '24 hours') at time zone 'Europe/Istanbul','DD.MM.YYYY HH24:MI:SS')||
      ' (Türkiye saati).','moderation',false
    from public.contributions c left join public.books b on b.id=c.book_id
    where c.id=r.contribution_id and c.user_id is not null;
    outcome:='suspended';
  elsif p_decision='reject' and rejections=1 then
    outcome:='rejected';
  end if;
  return outcome;
end $$;
revoke all on function public.review_contribution_report(text,uuid,text) from public,anon,authenticated;
grant execute on function public.review_contribution_report(text,uuid,text) to service_role;
