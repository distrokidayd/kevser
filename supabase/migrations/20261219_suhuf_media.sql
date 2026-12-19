alter table public.suhuf_posts
 add column media_kind text check(media_kind in ('image','video','audio')),
 add column media_object uuid unique,
 add constraint suhuf_media_pair check((media_kind is null)=(media_object is null));

create function public.suhuf_attachment(p_post uuid,p_viewer text)
returns uuid language sql stable security invoker set search_path='' as $$
 select s.media_object from public.suhuf_posts s join public.suhuf_pages p on p.member=s.member
 where s.id=p_post and (s.member=p_viewer or (p.visible and 'posts'=any(p.tabs)
 and s.published and not(('p-'||s.id::text)=any(p.hidden))))
$$;
revoke all on function public.suhuf_attachment(uuid,text) from public,anon,authenticated;
grant execute on function public.suhuf_attachment(uuid,text) to service_role;

create or replace function public.suhuf_post_list(p_member text,p_owner boolean)
returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('key','p-'||s.id,'section','posts','kind',s.kind,'media',s.media_kind,
   'title',s.title,'body',s.body,'source',s.source,'added',s.created_at,'pinned',s.pinned,
   'published',s.published,'revision',s.revision) order by s.pinned desc,s.created_at desc,s.id),'[]'::jsonb)
 from public.suhuf_posts s join public.suhuf_pages p on p.member=s.member
 where s.member=p_member and (p_owner or (p.visible and 'posts'=any(p.tabs) and s.published
 and not(('p-'||s.id::text)=any(p.hidden))))
$$;
