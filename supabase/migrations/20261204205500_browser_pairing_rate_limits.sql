create table if not exists public.browser_pairing_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  attempted_at timestamptz not null default now()
);
create index if not exists browser_pairing_attempts_ip_time_idx
  on public.browser_pairing_attempts(ip_hash, attempted_at desc);
alter table public.browser_pairing_attempts enable row level security;
revoke all on public.browser_pairing_attempts from anon, authenticated;
