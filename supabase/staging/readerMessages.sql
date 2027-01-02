-- Isolated preview only. Requires readerRelations.sql.
create table public.reader_messages(
 id uuid primary key default gen_random_uuid(),
 sender text not null references public.profiles(id) on delete cascade,
 recipient text not null references public.profiles(id) on delete cascade,
 body text not null check(length(body) between 1 and 4000 and body ~ '[^[:space:]]'),
 request_id uuid not null,
 created_at timestamptz not null default clock_timestamp(),
 check(sender<>recipient), unique(sender,request_id)
);
create index reader_message_pair on public.reader_messages
 (least(sender,recipient),greatest(sender,recipient),created_at desc,id desc);
alter table public.reader_messages enable row level security;
revoke all on public.reader_messages from public,anon,authenticated;
grant select,insert on public.reader_messages to service_role;

-- Actor comes exclusively from the server session. A request ID makes retries safe.
create function public.reader_conversation(actor text,peer text,body_text text default null,
 request_key uuid default null,older_than uuid default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare saved uuid; boundary timestamptz; page jsonb;
begin
 perform 1 from public.reader_connections
 where accepted and ((sender=actor and recipient=peer) or (sender=peer and recipient=actor))
 for share;
 if not found then raise exception 'friendship required' using errcode='42501'; end if;
 if (body_text is null)<>(request_key is null) or (body_text is not null and older_than is not null)
 then raise exception 'invalid message' using errcode='22023'; end if;
 if request_key is not null then
  insert into public.reader_messages(sender,recipient,body,request_id)
  values(actor,peer,body_text,request_key) on conflict(sender,request_id) do nothing;
  select id into saved from public.reader_messages
   where sender=actor and recipient=peer and request_id=request_key and body=body_text;
  if not found then raise exception 'request mismatch' using errcode='22023'; end if;
  return jsonb_build_object('id',saved);
 end if;
 if older_than is not null then
  select created_at into boundary from public.reader_messages
   where id=older_than and least(sender,recipient)=least(actor,peer) and greatest(sender,recipient)=greatest(actor,peer);
  if not found then raise exception 'invalid cursor' using errcode='22023'; end if;
 end if;
 with batch as (
  select id,sender=actor as mine,body,created_at from public.reader_messages
  where least(sender,recipient)=least(actor,peer) and greatest(sender,recipient)=greatest(actor,peer)
    and (older_than is null or (created_at,id)<(boundary,older_than))
  order by created_at desc,id desc limit 51
 ), visible as (select * from batch order by created_at desc,id desc limit 50)
 select jsonb_build_object('more',(select count(*)>50 from batch),
  'items',coalesce(jsonb_agg(visible order by created_at,id),'[]'::jsonb)) into page from visible;
 return page;
end $$;
revoke all on function public.reader_conversation(text,text,text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.reader_conversation(text,text,text,uuid,uuid) to service_role;
