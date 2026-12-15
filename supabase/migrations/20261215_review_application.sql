create function public.kevser_review_application(p_application uuid,p_admin text,p_action text,p_note text)
returns text language plpgsql security invoker set search_path='' as $$
declare
  a public.publisher_applications%rowtype;
  outcome text;
  msg text;
begin
  if nullif(trim(p_admin),'') is null or p_action is null or p_action not in ('approve','reject')
    or length(p_note)>500 then return 'invalid'; end if;
  select * into a from public.publisher_applications where id=p_application for update;
  if not found or a.status is distinct from 'pending' or a.user_id=p_admin then return 'conflict'; end if;
  perform 1 from public.profiles where id=a.user_id and is_publisher is not true
    and role is distinct from 'publisher' for update;
  if not found then return 'conflict'; end if;
  if exists(select 1 from public.publisher_applications where user_id=a.user_id and id<>a.id
    and (created_at>=a.created_at or status='approved')) then return 'conflict'; end if;
  outcome:=case when p_action='approve' then 'approved' else 'rejected' end;
  update public.publisher_applications set status=outcome,admin_decision=p_action,
    admin_decided_by=p_admin,admin_decided_at=now() where id=a.id;
  update public.profiles set is_publisher=(p_action='approve'),publisher_status=outcome where id=a.user_id;
  msg:=case when p_action='approve' then 'Yayıncı başvurunuz onaylandı. Profilinizden stüdyoya girebilirsiniz.'
    else 'Yayıncı başvurunuz reddedildi.' end;
  insert into public.user_notifications(user_id,title,message,type,is_read)
    values(a.user_id,'Yayıncı başvurusu',msg||coalesce(' '||nullif(trim(p_note),''),''),'publisher',false);
  return outcome;
end $$;
revoke all on function public.kevser_review_application(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.kevser_review_application(uuid,text,text,text) to service_role;
