create function public.claim_target_seal(p_member text,p_code text,p_slug text)
returns text language plpgsql security invoker set search_path='' as $$
declare seal public.seal_codes%rowtype;
begin
  if nullif(trim(p_member),'') is null or nullif(trim(p_code),'') is null
    or nullif(trim(p_slug),'') is null then return 'invalid'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_member,103));
  select * into seal from public.seal_codes where code=trim(p_code) for update;
  if not found or seal.book_id is null then return 'invalid'; end if;
  perform 1 from public.books where id=seal.book_id and slug=p_slug for share;
  if not found then return 'mismatch'; end if;
  return public.claim_book_seal(p_member,p_code);
end $$;
revoke all on function public.claim_target_seal(text,text,text) from public,anon,authenticated;
grant execute on function public.claim_target_seal(text,text,text) to service_role;
