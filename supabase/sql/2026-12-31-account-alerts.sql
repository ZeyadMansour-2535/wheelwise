-- Account-wide price alerts.
--
-- The recipient stops being a per-car subscription (price_alerts) and becomes every
-- account: every row in auth.users gets every change, on the address the account owns,
-- plus its linked Telegram chat if it has one. A new signup is a recipient the moment
-- its row exists.
--
-- price_notify_log is the ledger and the claim gate: one row per (account, change),
-- unique. A row that reached 'sent' is never sent again. A row that failed every channel
-- stays 'failed' and is re-offered on the next run, up to six attempts.
--
-- price_alert_prefs is the off switch: email_on / tg_on, both default true. The unsub
-- token in the mail footer turns both off for that account.
--
-- price_alerts, price_alert_log, alert_recipients and claim_alert_change are left in
-- place: they are the old per-car model, still what the alerts page reads, and no longer
-- what sends anything.

create table if not exists public.price_alert_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email_on boolean not null default true,
  tg_on boolean not null default true,
  unsub_token uuid not null default gen_random_uuid(),
  updated_at timestamptz not null default now()
);

alter table public.price_alert_prefs enable row level security;
revoke all on public.price_alert_prefs from anon, authenticated;
grant select, insert, update, delete on public.price_alert_prefs to service_role;

create table if not exists public.price_notify_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  car_id uuid not null references public.cars(id) on delete cascade,
  change_id text not null,
  old_price numeric,
  new_price numeric,
  status text not null default 'pending',
  email_status text,
  tg_status text,
  push_status text,
  attempts integer not null default 0,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (user_id, change_id)
);

create index if not exists price_notify_log_status_idx
  on public.price_notify_log (status, updated_at);
create index if not exists price_notify_log_change_idx
  on public.price_notify_log (change_id);

alter table public.price_notify_log enable row level security;
revoke all on public.price_notify_log from anon, authenticated;
grant select, insert, update, delete on public.price_notify_log to service_role;

-- Every account: its own address, its linked chat, and its switches.
create or replace function public.alert_accounts()
returns table(user_id uuid, email text, chat_id bigint, unsub_token uuid, email_on boolean, tg_on boolean)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  insert into public.price_alert_prefs (user_id)
  select u.id from auth.users u
  where not exists (select 1 from public.price_alert_prefs p where p.user_id = u.id)
  on conflict do nothing;

  return query
  select u.id, u.email::text, t.chat_id, p.unsub_token,
         coalesce(p.email_on, true), coalesce(p.tg_on, true)
  from auth.users u
  left join public.price_alert_prefs p on p.user_id = u.id
  left join lateral (
    select tl.chat_id from public.telegram_links tl
    where tl.user_id = u.id and tl.active and tl.chat_id is not null
    order by tl.linked_at desc nulls last
    limit 1
  ) t on true
  where u.email is not null;
end $$;

grant execute on function public.alert_accounts() to service_role;
revoke all on function public.alert_accounts() from public, anon, authenticated;

-- The footer link in every alert mail: stop the alerts for this account.
create or replace function public.unsubscribe_account_alerts(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare n int;
begin
  update public.price_alert_prefs
     set email_on = false, tg_on = false, updated_at = now()
   where unsub_token = p_token;
  get diagnostics n = row_count;
  return n > 0;
end $$;

grant execute on function public.unsubscribe_account_alerts(uuid) to anon, authenticated, service_role;

comment on table public.price_notify_log is
  'One row per (account, price change): the claim gate and the delivery record for account-wide alerts.';
comment on table public.price_alert_prefs is
  'Per-account switch for account-wide price alerts (email_on, tg_on) and the unsub token.';
