-- Persist the deterministic Alex plan alongside each task.
alter table public.tasks
  add column if not exists plan jsonb not null default '[]'::jsonb;
