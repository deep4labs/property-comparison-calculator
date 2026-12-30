-- MANUAL, DISPOSABLE QA DATABASE ONLY. Not an automatic Supabase migration.
-- A single row lock makes admission/quotas/replay atomic across processes.
-- No raw identities or requests are persisted; default gate is closed.
create schema if not exists property_gateway_qa;
revoke all on schema property_gateway_qa from public, anon, authenticated;

create table if not exists property_gateway_qa.config (
  singleton boolean primary key default true check(singleton),
  enabled boolean not null default false,
  global_daily_cap integer not null default 0 check(global_daily_cap between 0 and 20),
  user_daily_cap integer not null default 0 check(user_daily_cap between 0 and 3)
);
insert into property_gateway_qa.config(singleton) values(true) on conflict do nothing;
create table if not exists property_gateway_qa.requests (
  subject_hash text not null check(subject_hash ~ '^[a-f0-9]{64}$'),
  request_id uuid not null,
  fingerprint text not null check(fingerprint ~ '^[a-f0-9]{64}$'),
  day_utc date not null default (now() at time zone 'utc')::date,
  created_at timestamptz not null default now(),
  lease uuid not null default gen_random_uuid(),
  state text not null default 'reserved' check(state in ('reserved','complete','uncertain')),
  output jsonb,
  primary key(subject_hash, request_id),
  check (output is null or octet_length(output::text) <= 65536)
);
alter table property_gateway_qa.config enable row level security;
alter table property_gateway_qa.requests enable row level security;
revoke all on all tables in schema property_gateway_qa from public, anon, authenticated;

create or replace function public.property_gateway_reserve_qa_v1(p_subject_hash text,p_request_id uuid,p_fingerprint text)
returns jsonb language plpgsql security definer set search_path=pg_catalog,property_gateway_qa as $$
declare
  cfg property_gateway_qa.config%rowtype;
  old property_gateway_qa.requests%rowtype;
  new_lease uuid;
  today date := (clock_timestamp() at time zone 'utc')::date;
begin
  if p_subject_hash is null or p_subject_hash !~ '^[a-f0-9]{64}$' or p_fingerprint is null or p_fingerprint !~ '^[a-f0-9]{64}$' or p_request_id is null then
    return jsonb_build_object('state','invalid');
  end if;
  select * into cfg from property_gateway_qa.config where singleton for update;
  if not found or not cfg.enabled then return jsonb_build_object('state','closed'); end if;
  select * into old from property_gateway_qa.requests where subject_hash=p_subject_hash and request_id=p_request_id;
  if found then
    if old.fingerprint<>p_fingerprint then return jsonb_build_object('state','conflict'); end if;
    if old.state='complete' then return jsonb_build_object('state','replay','output',old.output); end if;
    return jsonb_build_object('state',old.state);
  end if;
  if (select count(*) from property_gateway_qa.requests where day_utc=today)>=cfg.global_daily_cap then
    return jsonb_build_object('state','global_limit');
  end if;
  if (select count(*) from property_gateway_qa.requests where day_utc=today and subject_hash=p_subject_hash)>=cfg.user_daily_cap then
    return jsonb_build_object('state','user_limit');
  end if;
  insert into property_gateway_qa.requests(subject_hash,request_id,fingerprint,day_utc)
    values(p_subject_hash,p_request_id,p_fingerprint,today) returning lease into new_lease;
  return jsonb_build_object('state','reserved_new','lease',new_lease);
end $$;
create or replace function public.property_gateway_finish_qa_v1(p_subject_hash text,p_request_id uuid,p_lease uuid,p_output jsonb)
returns boolean language plpgsql security definer set search_path=pg_catalog,property_gateway_qa as $$
declare affected integer;
begin
  if p_output is not null and (jsonb_typeof(p_output)<>'object' or octet_length(p_output::text)>65536) then return false; end if;
  -- A null output means outcome uncertain. Never release or re-admit the reservation.
  update property_gateway_qa.requests set state=case when p_output is null then 'uncertain' else 'complete' end,output=p_output
  where subject_hash=p_subject_hash and request_id=p_request_id and lease=p_lease and state='reserved';
  get diagnostics affected=row_count;
  return affected=1;
end $$;
revoke all on function public.property_gateway_reserve_qa_v1(text,uuid,text) from public, anon, authenticated;
revoke all on function public.property_gateway_finish_qa_v1(text,uuid,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.property_gateway_reserve_qa_v1(text,uuid,text) to service_role;
grant execute on function public.property_gateway_finish_qa_v1(text,uuid,uuid,jsonb) to service_role;
