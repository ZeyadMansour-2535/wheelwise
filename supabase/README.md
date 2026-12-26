# Supabase functions and database objects

Both functions here are deployed in the Supabase dashboard editor, and these files are the
copy of record. If you change one in the dashboard, change it here in the same edit, or the
two drift apart and the next person edits blind.

## price-refresh

`functions/price-refresh/index.ts` - the daily price run. POST-triggered.

It reads the Sayarat MCP endpoint, matches each car, writes price and provenance, appends to
`price_history`, writes one `price_update_log` row per run, sends price alerts, and returns JSON.

Env it needs: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SMTP_USER`, `SMTP_PASS`.
A missing `SMTP_PASS` breaks only the alerts, never the price run.

Rules it enforces, for whoever edits it later:

- A price moves only on a real source read.
- A single-run move over 15% is refused and logged in `large_jumps`.
- Matching order: trim, then same price, then nearest within tolerance, across at most one
  model year.
- `price_source_model_year` is null when the read is the trim's own year.
- Provenance is stamped on every matched car, whether or not the price moved.
- At most one `price_history` entry per day.
- No car is deleted and no field is blanked.
- `dry_run` writes only the log row.

### The schedule is not in the file

The pg_cron job `wheelwise-price-refresh` is scheduled `0 * * * *` in GMT. A guard inside the
job's SQL makes it fire once a day at 03:00 Cairo, and only when no clean non-dry run is
already logged for that Cairo day. `0 * * * *` reads hourly, so this note is the record: it is
a daily 03:00 Cairo run.

## price-alerts

`functions/price-alerts/index.ts` - the standalone sender, kept because `price-refresh` now
contains the same `sendPriceAlerts` loop. The two must not drift; `price-alerts` sends nothing
of its own accord unless it is called.

## Database objects the run relies on

- `price_update_log` - one row per run.
- `price_alias` - 19 rows mapping source names to catalogue names.
- `model_year_absence` - model years the source does not list.
- `cars` columns: `price_listing_status`, `price_listing_note`, `price_listing_checked_on`,
  `price_source_model_year`.
- Alerts: `price_alerts`, `price_alert_log`, and the `claim_alert_change(alert_id, change_id)`
  RPC. `price_alert_log` is unique on `(alert_id, change_id)`, so a change can be mailed once
  and only once, even across retries or two workers.
- Activity and quiz: `activity`, `quiz_results` (both row-level secured to the signed-in user).

## Who may run the two runner functions (26 Dec 2026)

`price-refresh` and `price-alerts` used to accept any caller holding the public anon key, which
is printed in `supabase-config.js` for anyone to read. Both now require the same shared-secret
header `tg-webhook` already uses:

    x-ww-run: <the value of the function secret WW_RUN_SECRET>

The check only arms itself when `WW_RUN_SECRET` exists, so **deploying the code changes nothing
on its own** and cannot stop the daily run. Arm it in this order, never another one:

1. Deploy both functions (dashboard editor, paste the file, Deploy).
2. Teach the scheduler the header - the pg_cron job `wheelwise-price-refresh`:

       select cron.alter_job(2, command := $job$
         select net.http_post(
           url := 'https://azjbxqslguijzjgdfrvb.supabase.co/functions/v1/price-refresh',
           headers := '{"Content-Type":"application/json","x-ww-run":"<SECRET>","Authorization":"Bearer sb_publishable_...","apikey":"sb_publishable_..."}'::jsonb,
           body := '{}'::jsonb, timeout_milliseconds := 180000)
         where (now() at time zone 'Africa/Cairo')::time >= time '03:00'
           and not exists (select 1 from public.price_update_log l
                           where (l.started_at at time zone 'Africa/Cairo')::date = (now() at time zone 'Africa/Cairo')::date
                             and l.finished_at is not null and l.errors is null and l.dry_run = false);
       $job$);

3. Only then set the secret `WW_RUN_SECRET` (Edge Functions -> Secrets) to the same value.
4. Prove it: a call with the header runs, a call without it answers 401, and the next 03:00
   Cairo run writes its usual `price_update_log` row.

To undo in a hurry: delete the `WW_RUN_SECRET` secret. The functions go back to their old
behaviour immediately, with no redeploy.

`ww-feedback` stays open (it has to be - it is the trial feedback box) but now has a brake:
3 reviews per IP per ten minutes, and 10 across the whole site in the same window, answered 429.
