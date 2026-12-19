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
           'title',r.reply_title,'summary',r.reply_summary,'language',r.reply_language,
             'media',r.media_kind,'mediaVersion',md5(r.media_digest),
             'content',r.content,'createdAt',r.created_at,'legacyAnswer',r.author_answer)
           order by coalesce(parent.created_at,r.created_at),coalesce(r.root_reply_id,r.id),r.root_reply_id nulls first,r.created_at,r.id)
         from public.discussion_threads t join public.discussion_replies r on r.thread_id=t.id
         left join public.profiles a on a.id=r.user_id
           left join public.discussion_replies parent on parent.id=r.root_reply_id and parent.thread_id=t.id
         where t.contribution_id=c.id and r.author_nomination and r.status='active'
         and (r.root_reply_id is null or parent.status='active')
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
