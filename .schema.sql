-- Price alerts: one row per user+car, plus a log that makes a second mail for the same change impossible.
create table if not exists public.price_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  car_id uuid not null references public.cars(id) on delete cascade,
  email text not null,
  active boolean not null default true,
  unsub_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  unique (user_id, car_id)
);
create table if not exists public.price_alert_log (
  id uuid primary key default gen_random_uuid(),
  alert_id uuid not null references public.price_alerts(id) on delete cascade,
  change_id text not null,
  sent_at timestamptz not null default now(),
  unique (alert_id, change_id)
);
alter table public.price_alerts enable row level security;
drop policy if exists "own alerts" on public.price_alerts;
create policy "own alerts" on public.price_alerts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Activity: what the account page's "نشاطي" section reads.
create table if not exists public.activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('viewed','search','quiz')),
  slug text,
  query text,
  created_at timestamptz not null default now()
);
alter table public.activity enable row level security;
drop policy if exists "own activity" on public.activity;
create policy "own activity" on public.activity for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Quiz results, kept properly instead of only in the browser.
create table if not exists public.quiz_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  answers jsonb,
  top_slug text,
  created_at timestamptz not null default now()
);
alter table public.quiz_results enable row level security;
drop policy if exists "own quiz" on public.quiz_results;
create policy "own quiz" on public.quiz_results for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

select table_name from information_schema.tables where table_schema='public' order by 1;
