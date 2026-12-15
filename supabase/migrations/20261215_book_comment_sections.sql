create function public.book_comment_sections(p_slug text)
returns table(id uuid,user_id text,book_id uuid,type text,content text,created_at timestamp,status text,source_language text,positive bigint,negative bigint,score bigint,edition integer)
language sql stable security invoker set search_path='' as $$
 select c.id,c.user_id,c.book_id,c.type,c.content,c.created_at,c.status,c.source_language,
        c.positive,c.negative,coalesce(e.score,c.score),e.edition
 from public.rank_book_comments(p_slug) c
 left join public.book_selection_entries e on e.contribution_id=c.id and e.book_id=c.book_id
 where (c.status='active' and (e.edition is not null or c.id in (select id from public.waiting_book_entries(p_slug))))
    or (c.status='suspended' and e.edition is null)
 order by coalesce(e.score,c.score) desc,c.created_at desc nulls last,c.id;
$$;
revoke all on function public.book_comment_sections(text) from public,anon,authenticated;
grant execute on function public.book_comment_sections(text) to service_role;
