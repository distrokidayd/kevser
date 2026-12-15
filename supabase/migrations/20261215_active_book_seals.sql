create view public.active_book_seals with (security_invoker=true) as
 select u.id as copy_id,u.user_id,u.book_id,s.language_code,s.product_number
 from public.user_books u join public.seal_codes s
 on s.code=u.seal_code and s.book_id=u.book_id and s.used_by=u.user_id
 where u.verified is true and s.is_used is true and nullif(trim(u.seal_code),'') is not null;
revoke all on public.active_book_seals from public,anon,authenticated;
grant select on public.active_book_seals to service_role;
-- FOR SHARE requires UPDATE privilege on at least one column.
-- The join view itself is not automatically updatable.
grant update(copy_id) on public.active_book_seals to service_role;
