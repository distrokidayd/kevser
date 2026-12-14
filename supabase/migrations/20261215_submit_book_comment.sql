create function public.submit_book_comment(p_member text, p_slug text, p_content text, p_language text default 'auto')
returns uuid language plpgsql security invoker set search_path='' as $$
declare work uuid; existing uuid; start_day timestamp;
begin
 if p_member is null or p_content is null or length(trim(p_content)) not between 1 and 5000 then raise exception using errcode='22023',message='invalid'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_member,101));
 select b.id into work from public.books b join public.user_books u on u.book_id=b.id
 where b.slug=p_slug and u.user_id=p_member and u.verified is true and nullif(trim(u.seal_code),'') is not null limit 1;
 if work is null then raise exception using errcode='P1001',message='seal required'; end if;
 select id into existing from public.contributions where user_id=p_member and book_id=work and content=trim(p_content) and type='commentary' limit 1;
 if existing is not null then return existing; end if;
 start_day:=date_trunc('day',now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul' at time zone 'UTC';
 if (select count(*) from public.contributions where user_id=p_member and created_at>=start_day)>=3 then raise exception using errcode='P1002',message='daily limit'; end if;
 insert into public.contributions(user_id,book_id,content,type,source_language) values(p_member,work,trim(p_content),'commentary',coalesce(nullif(p_language,''),'auto')) returning id into existing;
 return existing;
end $$;
revoke all on function public.submit_book_comment(text,text,text,text) from public,anon,authenticated;
grant execute on function public.submit_book_comment(text,text,text,text) to service_role;
