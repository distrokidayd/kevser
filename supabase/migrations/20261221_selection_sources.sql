-- Site-only review dependencies. Not a grant to publish or a Studio delivery.
-- Missing rows for older selections mean "unknown", never infer them from current nominations.
create table public.selection_sources (
 contribution_id uuid primary key references public.book_selection_entries(contribution_id),
 review_version text not null,
 replies jsonb not null check(jsonb_typeof(replies)='array')
);
alter table public.selection_sources enable row level security;
revoke all on public.selection_sources from public,anon,authenticated,service_role;
grant select,insert on public.selection_sources to service_role;
create index selection_reply_lookup on public.selection_sources using gin(replies jsonb_path_ops);

create or replace function public.record_book_round(p_slug text,p_version text,p_admin text)
returns integer language plpgsql security invoker set search_path='' as $$
declare work uuid; snapshot jsonb; issue integer;
begin
 select id into strict work from public.books where slug=p_slug for update;
 perform 1 from public.selection_policy for share;
 perform 1 from public.contributions where book_id=work order by id for update;
 snapshot:=public.review_book_round(p_slug);
 if snapshot->>'version' is distinct from p_version or (snapshot->>'remaining')::int<>0 or nullif(trim(p_admin),'') is null then
   raise exception using errcode='P1201',message='review required';
 end if;
 issue:=(snapshot->>'edition')::int;
 insert into public.book_selection_rounds(book_id,edition,threshold,carried,recorded_by,selection_mean,cutoff)
 values(work,issue,(snapshot->>'threshold')::int,(snapshot->>'nextThreshold')::int-40,p_admin,(snapshot->>'mean')::numeric,(snapshot->>'cutoff')::numeric);
 insert into public.book_selection_entries(book_id,edition,contribution_id,score)
 select work,issue,(item->>'id')::uuid,(item->>'score')::bigint from jsonb_array_elements(snapshot->'selected') item;
 -- Copy from the exact reviewed snapshot, never reread mutable reply nominations.
 insert into public.selection_sources(contribution_id,review_version,replies)
 select (item->>'id')::uuid,p_version,
   coalesce((select jsonb_agg(jsonb_build_object('id',r->>'id','root',r->>'root') order by pos)
     from jsonb_array_elements(item->'recommendedReplies') with ordinality as picked(r,pos)), '[]'::jsonb)
 from jsonb_array_elements(snapshot->'selected') item;
 insert into public.user_notifications(user_id,title,message,type,is_read)
 select c.user_id,'Katkılarınız yayımlandı',
   coalesce(nullif(b.title,''),b.slug)||' adlı eserin '||issue||'. baskısında '||count(*)||' katkınız yer aldı.',
   'publication:'||b.slug||':'||issue,false
 from public.book_selection_entries e
 join public.books b on b.id=e.book_id
 join public.contributions c on c.id=e.contribution_id and c.book_id=e.book_id
 where e.book_id=work and e.edition=issue and nullif(trim(c.user_id),'') is not null
 group by c.user_id,b.title,b.slug;
 update public.contributions set status='excluded',excluded_at_edition=issue
 where book_id=work and id in (select (item->>'id')::uuid from jsonb_array_elements(snapshot->'excluded') item);
 return issue;
end $$;
