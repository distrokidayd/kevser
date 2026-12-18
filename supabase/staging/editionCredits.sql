-- Isolated preview only. A trusted reviewer inserts a row after confirming
-- authorship and permission to display the member association. Delete to revoke.
create table public.edition_member_credits(
 edition_id text not null references public.classic_editions(id) on delete cascade,
 credit_role text not null check(credit_role in ('author','translator')),
 credited_name text not null check(length(trim(credited_name)) between 1 and 256),
 member_id text not null references public.profiles(id) on delete cascade,
 profile_source uuid,
 verified_at timestamptz not null default now(),
 primary key(edition_id,credit_role)
);
alter table public.edition_member_credits enable row level security;
revoke all on public.edition_member_credits from public, anon, authenticated, service_role;
grant select on public.edition_member_credits to service_role;
