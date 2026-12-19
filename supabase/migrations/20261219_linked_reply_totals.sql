-- Keep reply bodies, user identities and moderation fields on the source edition.
create view public.linked_reply_totals with (security_invoker=true) as
 select c.id as contribution_id, totals.reply_count, totals.reply_delta
 from public.contributions c
 cross join lateral (
   select count(distinct coalesce(r.root_reply_id,r.id)) as reply_count,
          coalesce(sum(r.score),0)::bigint as reply_delta
   from public.discussion_threads t
   join public.discussion_replies r on r.thread_id=t.id
   left join public.discussion_replies parent
     on parent.thread_id=t.id and parent.id=r.root_reply_id
   where t.contribution_id=c.id and r.status='active'
     and (r.root_reply_id is null or parent.status in ('active','withdrawn'))
 ) totals
 where c.status='active';
revoke all on public.linked_reply_totals from public,anon,authenticated;
grant select on public.linked_reply_totals to service_role;
