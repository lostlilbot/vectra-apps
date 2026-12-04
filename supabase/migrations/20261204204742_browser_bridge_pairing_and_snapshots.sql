-- User-owned Chrome Browser Bridge pairing and page snapshots.
create table if not exists public.browser_pairing_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  code_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists browser_pairing_codes_user_created_idx
  on public.browser_pairing_codes(user_id, created_at desc);

create table if not exists public.browser_bridge_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token_hash text not null,
  label text not null default 'Chrome Browser Bridge',
  last_seen_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists browser_bridge_tokens_user_created_idx
  on public.browser_bridge_tokens(user_id, created_at desc);

create table if not exists public.browser_page_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bridge_id uuid references public.browser_bridge_tokens(id) on delete set null,
  title text not null default '',
  url text not null,
  description text not null default '',
  page_text text not null default '',
  selected_text text not null default '',
  captured_at timestamptz not null default now()
);
create index if not exists browser_page_snapshots_user_captured_idx
  on public.browser_page_snapshots(user_id, captured_at desc);

alter table public.browser_pairing_codes enable row level security;
alter table public.browser_bridge_tokens enable row level security;
alter table public.browser_page_snapshots enable row level security;

drop policy if exists "Users create own browser pairing codes" on public.browser_pairing_codes;
create policy "Users create own browser pairing codes"
  on public.browser_pairing_codes for insert to authenticated
  with check (auth.uid() = user_id);
drop policy if exists "Users read own browser pairing codes" on public.browser_pairing_codes;
create policy "Users read own browser pairing codes"
  on public.browser_pairing_codes for select to authenticated
  using (auth.uid() = user_id);
drop policy if exists "Users revoke own unused pairing codes" on public.browser_pairing_codes;
create policy "Users revoke own unused pairing codes"
  on public.browser_pairing_codes for delete to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users read own browser bridges" on public.browser_bridge_tokens;
create policy "Users read own browser bridges"
  on public.browser_bridge_tokens for select to authenticated
  using (auth.uid() = user_id);
drop policy if exists "Users revoke own browser bridges" on public.browser_bridge_tokens;
create policy "Users revoke own browser bridges"
  on public.browser_bridge_tokens for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users read own browser page snapshots" on public.browser_page_snapshots;
create policy "Users read own browser page snapshots"
  on public.browser_page_snapshots for select to authenticated
  using (auth.uid() = user_id);
drop policy if exists "Users delete own browser page snapshots" on public.browser_page_snapshots;
create policy "Users delete own browser page snapshots"
  on public.browser_page_snapshots for delete to authenticated
  using (auth.uid() = user_id);

grant select, insert, delete on public.browser_pairing_codes to authenticated;
grant select, update on public.browser_bridge_tokens to authenticated;
grant select, delete on public.browser_page_snapshots to authenticated;
