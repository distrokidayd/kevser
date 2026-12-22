alter table public.book_room_posts add column request_id uuid, add column request_hash bytea;
create unique index room_member_request on public.book_room_posts(member,request_id) where request_id is not null;
grant update(request_id,request_hash) on public.book_room_posts to service_role;

create function public.post_room_once(p_member text,p_slug text,p_kind text,p_body text,p_request uuid,
 p_event uuid default null,p_title text default null,p_venue text default null,p_start timestamptz default null,
 p_link text default null,p_image uuid default null,p_digest text default null)
returns jsonb language plpgsql security invoker set search_path='' set timezone='UTC' as $$
declare item uuid; fingerprint bytea; previous bytea;
begin
 if p_request is null or p_member is null or (p_image is null)<>(p_digest is null)
    or (p_image is not null and (p_kind<>'event' or p_digest !~ '^[0-9a-f]{64}$')) then
   raise exception using errcode='22023',message='invalid request';
 end if;
 fingerprint:=sha256(convert_to(jsonb_build_array(p_slug,p_kind,p_body,p_event,p_title,p_venue,p_start,p_link,p_digest)::text,'UTF8'));
 perform pg_advisory_xact_lock(hashtextextended(p_member||':'||p_request::text,0));
 select id,request_hash into item,previous from public.book_room_posts where member=p_member and request_id=p_request;
 if found then
   if previous is distinct from fingerprint then raise exception using errcode='P1404',message='request mismatch'; end if;
   return jsonb_build_object('id',item,'duplicate',true);
 end if;
 item:=public.post_to_room(p_member,p_slug,p_kind,p_body,p_event,p_title,p_venue,p_start,p_link);
 update public.book_room_posts set request_id=p_request,request_hash=fingerprint,image_object=p_image where id=item;
 return jsonb_build_object('id',item,'duplicate',false);
end $$;
revoke all on function public.post_room_once(text,text,text,text,uuid,uuid,text,text,timestamptz,text,uuid,text) from public,anon,authenticated;
grant execute on function public.post_room_once(text,text,text,text,uuid,uuid,text,text,timestamptz,text,uuid,text) to service_role;
