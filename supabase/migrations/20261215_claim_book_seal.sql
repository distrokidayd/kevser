create function public.claim_book_seal(p_member text,p_code text)
returns text language plpgsql security invoker set search_path='' as $$
declare seal public.seal_codes%rowtype; owned public.user_books%rowtype;
begin
 if nullif(trim(p_member),'') is null or nullif(trim(p_code),'') is null then return 'invalid'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_member,103));
 select * into seal from public.seal_codes where code=trim(p_code) for update;
 if not found or seal.book_id is null then return 'invalid'; end if;
 if (seal.used_by is not null and seal.used_by<>p_member)
   or (seal.is_used and seal.used_by is null)
   or exists(select 1 from public.user_books where seal_code=seal.code
     and (user_id is distinct from p_member or book_id is distinct from seal.book_id))
 then return 'taken'; end if;
 select * into owned from public.user_books where user_id=p_member and book_id=seal.book_id
 and (seal_code=seal.code or (verified is not true and nullif(trim(seal_code),'') is null))
 order by (seal_code=seal.code) desc nulls last,verified desc nulls last,created_at asc,id limit 1 for update;
 insert into public.profiles(id) values(p_member) on conflict(id) do nothing;
 if owned.id is null then
   insert into public.user_books(user_id,book_id,seal_code,verified) values(p_member,seal.book_id,seal.code,true);
 else
   update public.user_books set verified=true,seal_code=seal.code where id=owned.id;
 end if;
 update public.seal_codes set used_by=p_member,is_used=true,used_at=coalesce(used_at,now() at time zone 'UTC') where id=seal.id;
 if owned.verified and owned.seal_code=seal.code then return 'already'; end if;
 return 'claimed';
end $$;
revoke all on function public.claim_book_seal(text,text) from public,anon,authenticated;
grant execute on function public.claim_book_seal(text,text) to service_role;
revoke insert,update,delete on public.user_books,public.seal_codes from public,anon,authenticated;
revoke select on public.seal_codes from public,anon,authenticated;
