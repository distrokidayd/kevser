alter table public.book_room_posts add column image_object uuid unique,
 add constraint event_image_only check(image_object is null or kind='event');

grant update(image_object) on public.book_room_posts to service_role;

create function public.create_room_event(p_member text,p_slug text,p_body text,p_title text,p_venue text,
 p_start timestamptz,p_link text,p_image uuid)
returns uuid language plpgsql security invoker set search_path='' as $$
declare item uuid;
begin
 item:=public.post_to_room(p_member,p_slug,'event',p_body,null,p_title,p_venue,p_start,p_link);
 update public.book_room_posts set image_object=p_image where id=item;
 return item;
end $$;

create function public.room_page(p_member text,p_slug text,p_kind text,p_event uuid default null,p_before uuid default null)
returns jsonb language sql stable security invoker set search_path='' as $$
 with viewer as (select exists(select 1 from public.profiles where id=p_member) as signed),
 messages as (
 select m.id,(m.image_object is not null) as has_image,m.body,m.title,m.venue,m.starts_at,m.link,m.created_at,
 case when v.signed then m.member end as member,
 case when v.signed then coalesce(nullif(p.username,''),'Okur') else '***' end as name,
 (select count(*) from public.book_room_posts a where a.event_id=m.id and a.book_id=m.book_id and a.kind='answer') as replies
 from public.book_room_posts m join public.books b on b.id=m.book_id join public.profiles p on p.id=m.member
 cross join viewer v where b.slug=p_slug and m.kind=p_kind and m.event_id is not distinct from p_event
 and (p_before is null or (m.created_at,m.id)<(
  select z.created_at,z.id from public.book_room_posts z
  where z.id=p_before and z.book_id=m.book_id and z.kind=p_kind and z.event_id is not distinct from p_event))
 order by m.created_at desc,m.id desc limit 51),
 page as (select * from messages order by created_at desc,id desc limit 50)
 select jsonb_build_object('signed',signed,'score',case when signed then public.reader_profile_score(p_member) end,
 'more',(select count(*)>50 from messages),'items',coalesce((select jsonb_agg(page order by created_at desc,id desc) from page),'[]'::jsonb)) from viewer
$$;

revoke all on function public.room_page(text,text,text,uuid,uuid),public.create_room_event(text,text,text,text,text,timestamptz,text,uuid) from public,anon,authenticated;
grant execute on function public.room_page(text,text,text,uuid,uuid),public.create_room_event(text,text,text,text,text,timestamptz,text,uuid) to service_role;
