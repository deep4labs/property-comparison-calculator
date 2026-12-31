-- Apply ONLY after confirming the authorized isolated Supabase target. Not an automatic production migration.
create table public.property_portal_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  active boolean not null default false,
  expires_at timestamptz not null
);
alter table public.property_portal_members enable row level security;
revoke all on table public.property_portal_members from anon, authenticated;
grant select (user_id, active, expires_at) on public.property_portal_members to authenticated;
grant select, insert, update, delete on public.property_portal_members to service_role;
create policy property_portal_read_own_active on public.property_portal_members for select to authenticated
  using ((select auth.uid()) = user_id and active and expires_at > now());
-- Owner/admin creates a confirmed user through the trusted Auth admin flow and grants membership.
-- Do not put admin API keys in Worker or app; no self-service grants; revoke by active=false.
