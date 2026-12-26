-- Keep the displayed price stable until the library write commits.
create function public.add_classic_offer(member text, edition text, expected_price integer)
returns text language plpgsql security invoker set search_path='' as $$
declare current_price integer;
begin
 select price_kurus into strict current_price
 from public.classic_editions where id=edition for share;
 if current_price is distinct from expected_price then
   raise exception 'PRICE_CHANGED' using errcode='P4090';
 end if;
 return public.add_classic_edition(member,edition);
end $$;
revoke all on function public.add_classic_offer(text,text,integer) from public,anon,authenticated;
grant execute on function public.add_classic_offer(text,text,integer) to service_role;
