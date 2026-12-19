-- The former endpoint could change a nomination without updating the author.
-- Retain all existing author_answer text and allow new messages through continue_reply.
revoke execute on function public.respond_to_reply(text,uuid,text,boolean,integer) from service_role;

create function public.nominate_series(p_member text,p_root uuid,p_choices jsonb)
returns integer language plpgsql security invoker set search_path='' as $$
declare target uuid; topic uuid; book_title text; total integer; updated integer;
begin
 if jsonb_typeof(p_choices) is distinct from 'array' then
   raise exception using errcode='22023',message='invalid list';
 end if;
 select c.id,t.id,coalesce(b.title,b.slug) into target,topic,book_title
 from public.discussion_replies r
 join public.discussion_threads t on t.id=r.thread_id
 join public.contributions c on c.id=t.contribution_id
 join public.books b on b.id=c.book_id
 where r.id=p_root and r.root_reply_id is null and r.status='active'
 and c.user_id=p_member and c.status='active' and c.type<>'translation'
 for share of c;
 if not found or exists(select 1 from public.book_selection_entries where contribution_id=target) then
   raise exception using errcode='P1001',message='unavailable';
 end if;
 perform 1 from public.discussion_replies where id=p_root and status='active' for update;
 if not found then raise exception using errcode='P1001',message='inactive'; end if;
 perform 1 from public.discussion_replies where thread_id=topic and (id=p_root or root_reply_id=p_root)
 and status='active' order by id for update;
 get diagnostics total = row_count;
 if total<>jsonb_array_length(p_choices) or total<>(
   select count(distinct r.id) from jsonb_to_recordset(p_choices) x(id uuid,revision integer,selected boolean)
   join public.discussion_replies r on r.id=x.id and r.author_revision=x.revision
   where x.selected is not null and r.status='active' and r.thread_id=topic
   and (r.id=p_root or r.root_reply_id=p_root)
 ) then raise exception using errcode='P1002',message='refresh series'; end if;
 with changes as (
   update public.discussion_replies r set author_nomination=x.selected,author_revision=r.author_revision+1
   from jsonb_to_recordset(p_choices) x(id uuid,revision integer,selected boolean)
   where r.id=x.id and r.author_nomination<>x.selected
   returning r.user_id,r.author_nomination
 ), notices as (
   insert into public.user_notifications(user_id,title,message,type,is_read)
   select user_id,'Baskı önerisi',book_title||' için '||count(*)||
     case when author_nomination then ' yanıtınız ana katkıyla birlikte baskıya önerildi.'
     else ' yanıtınız için baskı önerisi geri çekildi.' end,
     'reply-nomination:'||p_root::text,false
   from changes where user_id<>p_member group by user_id,author_nomination
 )
 select count(*) into updated from changes;
 return updated;
end $$;
revoke all on function public.nominate_series(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.nominate_series(text,uuid,jsonb) to service_role;

create or replace function public.review_book_round(p_slug text)
returns jsonb language sql stable security invoker set search_path='' as $$
with preview as materialized (select public.preview_book_round(p_slug) as info, changed_at as policy_version
 from public.selection_policy where singleton),
details as materialized (
 select info || jsonb_build_object(
   'policyVersion',policy_version,
   'selected',coalesce((select jsonb_agg(item || jsonb_build_object('content',c.content,'author',p.username,
      'recommendedReplies',coalesce((
         select jsonb_agg(jsonb_build_object('id',r.id,'root',r.root_reply_id,'author',a.username,
           'content',r.content,'createdAt',r.created_at,'legacyAnswer',r.author_answer)
           order by coalesce(r.root_reply_id,r.id),r.root_reply_id nulls first,r.created_at,r.id)
         from public.discussion_threads t join public.discussion_replies r on r.thread_id=t.id
         left join public.profiles a on a.id=r.user_id
         where t.contribution_id=c.id and r.author_nomination and r.status='active'
         and (r.root_reply_id is null or exists(select 1 from public.discussion_replies root
           where root.id=r.root_reply_id and root.status='active'))
       ),'[]'::jsonb),
      'type',c.type,'mediaVersion',md5(to_jsonb(m)::text)) order by n)
      from jsonb_array_elements(info->'selected') with ordinality as picked(item,n)
      join public.contributions c on c.id=(item->>'id')::uuid
      left join public.contribution_media m on m.contribution_id=c.id
      left join public.profiles p on p.id=c.user_id),'[]'::jsonb),
   'potential',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'score',c.score,'content',c.content,
      'qualified',exists(select 1 from public.qualified_entries(p_slug) q where q.id=c.id),'type',entry.type,'author',p.username,'mediaVersion',md5(to_jsonb(m)::text)) order by c.id)
      from public.waiting_book_entries(p_slug) c
      join public.contributions entry on entry.id=c.id
      left join public.profiles p on p.id=entry.user_id
      left join public.contribution_media m on m.contribution_id=c.id
      where (info->>'mean')::numeric>=1 and c.score<=-(info->>'mean')::numeric
      and not exists(select 1 from jsonb_array_elements(info->'selected') s where (s->>'id')::uuid=c.id)),'[]'::jsonb)
 ) as report from preview
)
select report || jsonb_build_object('version',md5(report::text),
 'excluded',case when report->>'cutoff' is null then '[]'::jsonb else report->'potential' end) from details;
$$;
