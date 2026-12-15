create function public.suggest_translation(p_member text,p_slug text,p_edition text,p_source text,p_section text,p_language text,p_translation text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare work uuid; existing uuid; start_day timestamp; payload text;
begin
 if coalesce(length(trim(p_source)),0) not between 1 and 12000 or coalesce(length(trim(p_section)),0) not between 1 and 200
 or coalesce(length(trim(p_language)),0) not between 1 and 60 or coalesce(length(trim(p_translation)),0) not between 1 and 12000 then
 raise exception using errcode='22023',message='invalid'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_member,101));
 select b.id into work from public.books b join public.active_book_seals u on u.book_id=b.id
 where b.slug=p_slug and u.user_id=p_member limit 1 for share of u;
 if work is null then raise exception using errcode='P1001',message='seal required'; end if;
 perform 1 from public.classic_editions where id=p_edition and book_id=work for share;
 if not found then raise exception using errcode='P1003',message='edition mismatch'; end if;
 payload:=jsonb_build_object('edition',p_edition,'section',trim(p_section),'source',trim(p_source),'language',trim(p_language),'translation',trim(p_translation))::text;
 select id into existing from public.contributions where user_id=p_member and book_id=work and content=payload and type='translation' limit 1;
 if existing is not null then return existing; end if;
 start_day:=date_trunc('day',now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul' at time zone 'UTC';
 if (select count(*) from public.contributions where user_id=p_member and created_at>=start_day)>=3 then raise exception using errcode='P1002',message='daily limit'; end if;
 insert into public.contributions(user_id,book_id,content,type,source_language) values(p_member,work,payload,'translation',trim(p_language)) returning id into existing;
 return existing;
end $$;
revoke all on function public.suggest_translation(text,text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.suggest_translation(text,text,text,text,text,text,text) to service_role;
