-- WheelWise notifications: one message per change, per recipient, on the channels
-- that recipient has linked. Applied 2026-12-30.

-- 1. What we last told this alert about, so a price is never announced twice even if
--    two callers compute a different change id for the same move.
alter table public.price_alerts add column if not exists last_sent_price numeric;
alter table public.price_alerts add column if not exists last_sent_at timestamptz;

-- 2. The gate. Unchanged for callers that pass two arguments.
create or replace function public.claim_alert_change(p_alert_id uuid, p_change_id text, p_price numeric default null)
returns boolean
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_last numeric;
  v_inserted boolean;
begin
  select last_sent_price into v_last from public.price_alerts where id = p_alert_id;
  if p_price is not null and v_last is not null and v_last = p_price then
    return false;                       -- this alert has already been told about this price
  end if;
  insert into public.price_alert_log(alert_id, change_id) values (p_alert_id, p_change_id)
    on conflict (alert_id, change_id) do nothing;
  v_inserted := found;
  if not v_inserted then
    return false;                       -- this change already went out
  end if;
  update public.price_alerts
     set last_sent_price = coalesce(p_price, last_sent_price),
         last_sent_at = now()
   where id = p_alert_id;
  return true;
end
$function$;

-- 3. Who to tell and where: the account's own address and the chat it linked.
--    Never a mailbox copied off a session, never a fixed address.
create or replace function public.alert_recipients()
returns table(alert_id uuid, user_id uuid, email text, chat_id bigint, car_id uuid, unsub_token uuid)
language sql
security definer
set search_path to 'public'
as $function$
  select a.id, a.user_id, u.email::text, t.chat_id, a.car_id, a.unsub_token
  from public.price_alerts a
  join auth.users u on u.id = a.user_id
  left join public.telegram_links t on t.user_id = a.user_id and t.active
  where a.active
$function$;
revoke all on function public.alert_recipients() from public;
revoke all on function public.alert_recipients() from anon;
revoke all on function public.alert_recipients() from authenticated;
grant execute on function public.alert_recipients() to service_role;

-- 4. The owner, for the notifications that belong to the site rather than to a
--    subscriber (the feedback box).
create or replace function public.owner_recipient()
returns table(email text, chat_id bigint)
language sql
security definer
set search_path to 'public'
as $function$
  select u.email::text, t.chat_id
  from auth.users u
  left join public.telegram_links t on t.user_id = u.id and t.active
  where u.id = (select value::uuid from public.app_settings where key = 'owner_user_id')
  limit 1
$function$;
revoke all on function public.owner_recipient() from public;
revoke all on function public.owner_recipient() from anon;
revoke all on function public.owner_recipient() from authenticated;
grant execute on function public.owner_recipient() to service_role;

-- 5. The two live alerts were created while signed in to the site's own test account.
--    They belong to the person who asked for them.
update public.price_alerts a
   set user_id = '66a55214-0c7c-4b92-9383-6959918b6480',
       email = (select u.email from auth.users u where u.id = '66a55214-0c7c-4b92-9383-6959918b6480')
 where a.user_id = '209126f5-fa1a-44d2-9f2d-2d22a398fe33';

-- 6. Who the site's own notifications go to.
insert into public.app_settings(key, value)
values ('owner_user_id', '66a55214-0c7c-4b92-9383-6959918b6480')
on conflict (key) do update set value = excluded.value, updated_at = now();

-- 7. Proof for the run.
select json_build_object(
  'alerts', (select json_agg(json_build_object('id',id,'user',user_id,'email',email,'car',car_id,'last_sent_price',last_sent_price)) from public.price_alerts),
  'claim_3args', (select count(*) from pg_proc where proname='claim_alert_change' and pronargs=3),
  'recipients_fn', (select count(*) from pg_proc where proname='alert_recipients'),
  'owner_fn', (select count(*) from pg_proc where proname='owner_recipient'),
  'owner_row', (select value from public.app_settings where key='owner_user_id')
)::text as j;
