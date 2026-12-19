-- A quote stores only a reference. Never persist a copy of another member's text.
alter table public.suhuf_posts add column quoted_post uuid references public.suhuf_posts(id) on delete set null,
 add constraint distinct_source check(quoted_post<>id);

create function public.suhuf_quote_preview(p_post uuid)
returns jsonb language sql stable strict security invoker set search_path='' as $$
 select jsonb_build_object('handle',p.handle,'name',p.display_name,'key','p-'||s.id,
 'title',s.title,'excerpt',left(s.body,350),'more',length(s.body)>350,'media',s.media_kind)
 from public.suhuf_posts s join public.suhuf_pages p on p.member=s.member
 where s.id=p_post and p.visible and s.published and 'posts'=any(p.tabs)
 and not(('p-'||s.id::text)=any(p.hidden))
$$;
revoke all on function public.suhuf_quote_preview(uuid) from public,anon,authenticated;
grant execute on function public.suhuf_quote_preview(uuid) to service_role;

create function public.check_suhuf_quote()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if new.quoted_post is not null and public.suhuf_quote_preview(new.quoted_post) is null then
   raise exception using errcode='P1501',message='source unavailable';
 end if;
 return new;
end $$;
revoke all on function public.check_suhuf_quote() from public,anon,authenticated;
create trigger check_suhuf_quote before insert or update of quoted_post on public.suhuf_posts
 for each row execute function public.check_suhuf_quote();

create or replace function public.suhuf_post_list(p_member text,p_owner boolean)
returns jsonb language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('key','p-'||s.id,'section','posts','kind',s.kind,'media',s.media_kind,
   'quoted',s.quoted_post is not null,'reference',public.suhuf_quote_preview(s.quoted_post),
   'title',s.title,'body',s.body,'source',s.source,'added',s.created_at,'pinned',s.pinned,
   'published',s.published,'revision',s.revision) order by s.pinned desc,s.created_at desc,s.id),'[]'::jsonb)
 from public.suhuf_posts s join public.suhuf_pages p on p.member=s.member
 where s.member=p_member and (p_owner or (p.visible and 'posts'=any(p.tabs) and s.published
 and not(('p-'||s.id::text)=any(p.hidden))))
$$;
