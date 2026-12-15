alter table public.discussion_replies add column request_id uuid;
create unique index discussion_reply_request on public.discussion_replies(user_id,request_id);
revoke insert,update,delete on public.discussion_replies,public.discussion_threads from public,anon,authenticated;

create function public.join_book_discussion(p_member text,p_contribution uuid,p_thread uuid,p_content text,p_request uuid)
returns uuid language plpgsql security invoker set search_path='' as $$
declare target uuid; topic uuid; answer uuid;
begin
 if (p_contribution is null)=(p_thread is null) then raise exception using errcode='22023',message='invalid target'; end if;
 target:=p_contribution;
 if p_thread is not null then
   select contribution_id into target from public.discussion_threads where id=p_thread for share;
 end if;
 perform 1 from public.contributions c join public.user_books b on b.book_id=c.book_id
 where c.id=target and c.status='active' and c.type<>'translation'
 and b.user_id=p_member and b.verified and nullif(trim(b.seal_code),'') is not null for share of c,b;
 if not found then raise exception using errcode='P1001',message='seal required'; end if;
 insert into public.discussion_threads(contribution_id,started_by) values(target,p_member)
 on conflict(contribution_id) do nothing;
 select id into strict topic from public.discussion_threads where contribution_id=target;
 if p_content is not null then
  if length(trim(p_content)) not between 1 and 5000 then raise exception using errcode='22023',message='invalid content'; end if;
  insert into public.discussion_replies(thread_id,user_id,content,request_id)
  values(topic,p_member,trim(p_content),p_request)
  on conflict(user_id,request_id) do nothing returning id into answer;
  if answer is null and not exists(select 1 from public.discussion_replies where user_id=p_member and request_id=p_request and thread_id=topic and content=trim(p_content)) then
    raise exception using errcode='22023',message='request mismatch';
  end if;
 end if;
 return topic;
end $$;
revoke all on function public.join_book_discussion(text,uuid,uuid,text,uuid) from public,anon,authenticated;
grant execute on function public.join_book_discussion(text,uuid,uuid,text,uuid) to service_role;
