-- Apply after discussion_reply and publisher_review in an isolated database.
alter table public.discussion_replies
 add column author_answer text,
 add column author_nomination boolean not null default false,
 add column author_revision integer not null default 0;

create function public.respond_to_reply(p_member text,p_reply uuid,p_answer text,p_nominate boolean,p_revision integer)
returns integer language plpgsql security invoker set search_path='' as $$
declare v_revision integer;
begin
 if p_revision is null or p_revision<0 or p_nominate is null or p_answer is null then
   raise exception using errcode='22023',message='invalid response';
 end if;
 -- Only the original contributor can respond. A nomination never publishes the reply.
 perform 1 from public.discussion_replies r
 join public.discussion_threads t on t.id=r.thread_id
 join public.contributions c on c.id=t.contribution_id
 join public.active_book_seals b on b.book_id=c.book_id and b.user_id=c.user_id
 where r.id=p_reply and c.user_id=p_member and r.status='active' and c.status='active'
 and c.type<>'translation' for update of r for share of t,c,b;
 if not found then raise exception using errcode='P1001',message='unavailable'; end if;
 update public.discussion_replies set author_answer=nullif(trim(p_answer),''),
   author_nomination=p_nominate,author_revision=author_revision+1
 where id=p_reply and author_revision=p_revision returning author_revision into v_revision;
 if not found then raise exception using errcode='P1002',message='stale revision'; end if;
 return v_revision;
end $$;
revoke all on function public.respond_to_reply(text,uuid,text,boolean,integer) from public,anon,authenticated;
grant execute on function public.respond_to_reply(text,uuid,text,boolean,integer) to service_role;
