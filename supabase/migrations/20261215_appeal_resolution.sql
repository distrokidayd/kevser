alter table public.appeals add column reply_id uuid references public.discussion_replies(id);
create function public.resolve_contribution_appeal(p_admin text,p_appeal uuid,p_action text)
returns text language plpgsql security invoker set search_path='' as $$
declare
  r public.reports%rowtype;
  owner_id text;
  decided timestamptz;
  result text;
begin
  if nullif(trim(p_admin),'') is null or p_action is null or p_action not in ('accept','reject') then
    raise exception using errcode='P1310',message='invalid decision';
  end if;
  select * into r from public.reports where id=(select report_id from public.appeals where id=p_appeal)
    and num_nonnulls(reply_id,contribution_id)=1 and admin_decision is null and admin_decided_at is null for update;
  if not found then raise exception using errcode='P1311',message='closed report'; end if;
  if r.reply_id is not null then
    select user_id into owner_id from public.discussion_replies where id=r.reply_id and status='suspended' for update;
  else
    select user_id into owner_id from public.contributions
    where id=r.contribution_id and status='suspended' for update;
  end if;
  if not found then raise exception using errcode='P1311',message='not suspended'; end if;
  decided:=clock_timestamp();
  result:=case when p_action='accept' then 'accepted' else 'rejected' end;
  update public.appeals set status=result,admin_decision=p_action,admin_decided_by=p_admin,admin_decided_at=decided
    where id=p_appeal and report_id=r.id and contribution_id is not distinct from r.contribution_id
      and reply_id is not distinct from r.reply_id and user_id=owner_id
      and status='pending' and admin_decision is null and admin_decided_at is null;
  if not found then raise exception using errcode='P1311',message='invalid appeal'; end if;
  if p_action='accept' then
    if r.reply_id is not null then
      update public.discussion_replies set status='active' where id=r.reply_id;
    else
      update public.contributions set status='active' where id=r.contribution_id;
    end if;
  end if;
  update public.reports set admin_decision=case when p_action='accept' then 'restore_from_appeal'
    else 'keep_suspended_from_appeal' end,admin_decided_by=p_admin,admin_decided_at=decided where id=r.id;
  if r.reply_id is not null then
    insert into public.user_notifications(user_id,title,message,type,is_read)
    values(owner_id,'Yanıt itirazı kararı',case when p_action='accept' then 'İtirazınız kabul edildi. Yanıtınız yeniden okurlara açık.'
      else 'İtirazınız reddedildi. Yanıtınız askıda kaldı.' end,'moderation',false);
    return result;
  end if;
  insert into public.user_notifications(user_id,title,message,type,is_read)
  select owner_id,'İtiraz kararı · '||coalesce(b.title,'Kevser'),
    case when p_action='accept' then 'İtirazınız kabul edildi. Katkınız yeniden okurlara açık.'
      else 'İtirazınız reddedildi. Katkınız askıda kaldı.' end,'moderation',false
  from public.contributions c left join public.books b on b.id=c.book_id where c.id=r.contribution_id;
  return result;
end $$;
revoke all on function public.resolve_contribution_appeal(text,uuid,text) from public,anon,authenticated;
grant execute on function public.resolve_contribution_appeal(text,uuid,text) to service_role;
