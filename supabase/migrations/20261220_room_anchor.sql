-- Find the immediate newer neighbour in the same room, even across many pages.
create function public.room_at_post(p_member text,p_slug text,p_kind text,p_event uuid,p_anchor uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
 with boundary as (
   select n.id from public.book_room_posts a
   join public.books b on b.id=a.book_id
   join public.book_room_posts n on n.book_id=a.book_id and n.kind=a.kind
     and n.event_id is not distinct from a.event_id
     and (n.created_at,n.id)>(a.created_at,a.id)
   where b.slug=p_slug and a.kind=p_kind and a.event_id is not distinct from p_event and a.id=p_anchor
   order by n.created_at,n.id limit 1
 )
 select public.room_page(p_member,p_slug,p_kind,p_event,(select id from boundary))
        ||jsonb_build_object('held',(select id from boundary))
$$;
revoke all on function public.room_at_post(text,text,text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.room_at_post(text,text,text,uuid,uuid) to service_role;
