create table public.publisher_pages (
 id uuid primary key default gen_random_uuid(),
 owner_id text unique not null,
 revision integer not null default 1,
 draft jsonb not null,
 live jsonb
);
alter table public.publisher_pages enable row level security;
revoke all on public.publisher_pages from public, anon, authenticated;
grant select,insert,update on public.publisher_pages to service_role;

-- Preserve discussion identity when a title is corrected or temporarily withdrawn.
create function public.sync_publisher_shelf() returns trigger language plpgsql
set search_path = public, pg_temp as $$
declare b jsonb;
begin
 if new.live is distinct from old.live then
  for b in select value from jsonb_array_elements(new.live->'books') loop
   insert into public.books(slug,title,author)
    values ('pub-'||new.id||'-'||(b->>'id'), b->>'title', b->>'author')
    on conflict(slug) do update set title=excluded.title,author=excluded.author;
  end loop;
 end if;
 return new;
end $$;
create trigger sync_publisher_shelf after insert or update on public.publisher_pages
 for each row execute function public.sync_publisher_shelf();
