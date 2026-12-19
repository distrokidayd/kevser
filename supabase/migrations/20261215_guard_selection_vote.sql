create function public.guard_selection_vote()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
 perform 1 from public.contributions where id=new.contribution_id and status='active' and type<>'translation' for share;
 if not found or exists(select 1 from public.book_selection_entries where contribution_id=new.contribution_id) then
  raise exception using errcode='P1101',message='inactive';
 end if;
 return new;
end $$;
revoke all on function public.guard_selection_vote() from public,anon,authenticated;
create trigger guard_selection_vote before insert or update on public.contribution_votes
for each row execute function public.guard_selection_vote();
