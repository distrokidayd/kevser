alter table public.discussion_replies
 add column reply_title text check(length(reply_title)<=60),
 add column reply_summary text check(length(reply_summary)<=140),
 add column reply_language text check(reply_language ~ '^[a-z]{2,3}$');

create function public.write_reader_reply(p_member text,p_contribution uuid,p_root uuid,p_content text,
 p_request uuid,p_title text,p_summary text,p_language text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare topic uuid;
begin
 if p_request is null or p_language is null or nullif(trim(p_content),'') is null then
   raise exception using errcode='22023',message='incomplete reply';
 end if;
 if p_root is null then
   topic:=public.join_book_discussion(p_member,p_contribution,null,p_content,p_request);
 else
   topic:=public.continue_reply(p_member,p_contribution,p_root,p_content,p_request);
 end if;
 update public.discussion_replies set reply_title=p_title,reply_summary=p_summary,reply_language=p_language
 where user_id=p_member and request_id=p_request and thread_id=topic and status='active'
 and (reply_language is null or (reply_title is not distinct from p_title
 and reply_summary is not distinct from p_summary and reply_language=p_language));
 if not found then raise exception using errcode='22023',message='request mismatch'; end if;
 return topic;
end $$;
revoke all on function public.write_reader_reply(text,uuid,uuid,text,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.write_reader_reply(text,uuid,uuid,text,uuid,text,text,text) to service_role;
