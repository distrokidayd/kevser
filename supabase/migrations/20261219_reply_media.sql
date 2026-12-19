alter table public.discussion_replies
 add column media_kind text check(media_kind in ('audio','video')),
 add column media_object uuid unique,
 add column media_digest text check(media_digest ~ '^[0-9a-f]{64}$'),
 add constraint complete_reply_media check(num_nonnulls(media_kind,media_object,media_digest) in (0,3));

create function public.attach_reader_media(p_member text,p_contribution uuid,p_root uuid,p_request uuid,
 p_title text,p_summary text,p_language text,p_kind text,p_object uuid,p_digest text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare topic uuid; obj uuid;
begin
 if p_object is null or p_kind is null or p_digest is null or p_kind not in ('audio','video') then
   raise exception using errcode='22023',message='invalid media';
 end if;
 perform pg_advisory_xact_lock(hashtextextended(p_request::text,191));
 if exists(select 1 from public.discussion_replies where user_id=p_member and request_id=p_request
   and (media_digest is distinct from p_digest or media_kind is distinct from p_kind)) then
   raise exception using errcode='22023',message='different upload';
 end if;
 topic:=public.write_reader_reply(p_member,p_contribution,p_root,
   case when p_kind='audio' then 'Sesli yanıt' else 'Görüntülü yanıt' end,p_request,p_title,p_summary,p_language);
 update public.discussion_replies set media_object=coalesce(media_object,p_object),media_kind=p_kind,media_digest=p_digest
 where user_id=p_member and request_id=p_request and thread_id=topic returning media_object into strict obj;
 return jsonb_build_object('thread_id',topic,'duplicate',obj<>p_object);
end $$;

create function public.active_reply_media(p_id uuid)
returns table(object_id uuid,kind text) language sql stable security invoker set search_path='' as $$
 select r.media_object,r.media_kind from public.discussion_replies r
 join public.discussion_threads t on t.id=r.thread_id
 join public.contributions c on c.id=t.contribution_id
 where r.id=p_id and r.media_object is not null and r.status='active' and c.status='active'
 and (r.root_reply_id is null or exists(select 1 from public.discussion_replies rr
 where rr.id=r.root_reply_id and rr.status in ('active','withdrawn')))
$$;
revoke all on function public.attach_reader_media(text,uuid,uuid,uuid,text,text,text,text,uuid,text),public.active_reply_media(uuid) from public,anon,authenticated;
grant execute on function public.attach_reader_media(text,uuid,uuid,uuid,text,text,text,text,uuid,text),public.active_reply_media(uuid) to service_role;
