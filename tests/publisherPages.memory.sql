-- Fixture for a fresh in-memory PostgreSQL instance only.
-- Run after 20261231_publisher_pages.sql with a minimal books table.
begin;
do $$
declare
  a uuid;
  b uuid;
  first_book jsonb := '{"books":[{"id":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","title":"Kıyı","author":"Deniz"}]}';
  second_book jsonb := jsonb_set(first_book,'{books,0,title}','"Göl"');
begin
  if has_table_privilege('anon','public.publisher_pages','select')
     or has_table_privilege('authenticated','public.publisher_pages','select')
     or has_table_privilege('authenticated','public.publisher_pages','update') then
    raise exception 'Direct access to publisher drafts';
  end if;
  insert into publisher_pages(owner_id,draft) values ('test-a',first_book) returning id into a;
  insert into publisher_pages(owner_id,draft,live) values ('test-b',second_book,second_book) returning id into b;
  if (select count(*) from books) <> 1 then raise exception 'Draft reached shelf'; end if;
  update publisher_pages set live=draft,revision=2 where owner_id='test-a' and revision=1;
  update publisher_pages set live=null where owner_id='test-a' and revision=1;
  if found then raise exception 'Stale write accepted'; end if;
  update publisher_pages set draft=second_book where owner_id='test-a';
  if (select live from publisher_pages where id=a) is distinct from first_book
     or (select count(*) from books) <> 2 then raise exception 'Live snapshot lost'; end if;
  update publisher_pages set live=draft where owner_id='test-a';
  if (select count(*) from books where title='Göl') <> 2 then raise exception 'Book identity changed'; end if;
  update publisher_pages set live=null where owner_id='test-a';
  if (select live from publisher_pages where id=b) is distinct from second_book
     or (select count(*) from books) <> 2 then raise exception 'Withdrawal affected another page or discussion'; end if;
end $$;
rollback;
