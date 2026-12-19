create function public.rank_book_comments(p_slug text)
returns table(id uuid,user_id text,book_id uuid,type text,content text,created_at timestamp,status text,source_language text,positive bigint,negative bigint,score bigint)
language sql stable security invoker set search_path='' as $$
 select c.id,c.user_id,c.book_id,c.type,c.content,c.created_at,c.status,c.source_language,
 coalesce(sum(v.value) filter(where v.value>0),0) as positive,
 -coalesce(sum(v.value) filter(where v.value<0),0) as negative,
 coalesce(sum(v.value),0) as score
 from public.books b join public.contributions c on c.book_id=b.id
 left join public.contribution_votes v on v.contribution_id=c.id
 where b.slug=p_slug and (c.type='commentary' or exists(
   select 1 from public.contribution_media m where m.contribution_id=c.id and m.member_id=c.user_id
    and m.book_id=c.book_id and m.kind=c.type))
 group by c.id order by score desc,c.created_at desc nulls last,c.id;
$$;
revoke all on function public.rank_book_comments(text) from public,anon,authenticated;
grant execute on function public.rank_book_comments(text) to service_role;
