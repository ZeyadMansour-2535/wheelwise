-- Browser push: one row per browser subscription. A signed-out visitor has user_id null
-- and is tied to the endpoint alone; a signed-in one carries their id.
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  ua text,
  created_at timestamptz not null default now(),
  last_ok_at timestamptz,
  fail_count integer not null default 0
);

create index if not exists push_subscriptions_user_idx on public.push_subscriptions(user_id);

alter table public.push_subscriptions enable row level security;

-- Only the owner may read the table. The client never talks to it directly: the
-- ww-push function writes and prunes with the service role, so no anon policy exists
-- and no visitor can read another person's subscription.
drop policy if exists push_owner_read on public.push_subscriptions;
create policy push_owner_read on public.push_subscriptions
  for select to authenticated using (public.is_owner());

grant all on public.push_subscriptions to service_role;

-- The alert log records what the push step did, next to the email and Telegram columns.
alter table public.price_alert_log add column if not exists push_status text;
alter table public.price_alert_log add column if not exists push_message_id text;
