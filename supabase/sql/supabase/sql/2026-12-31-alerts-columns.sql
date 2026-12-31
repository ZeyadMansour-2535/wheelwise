alter table public.price_update_log
  add column if not exists alerts_sent    integer not null default 0,
  add column if not exists alerts_skipped integer not null default 0,
  add column if not exists alerts_failed  integer not null default 0;

update public.price_update_log set alerts_failed = 1 where id = 27;

select json_build_object(
  'cols', (select json_agg(column_name order by ordinal_position) from information_schema.columns
            where table_schema='public' and table_name='price_update_log'),
  'run27', (select to_jsonb(r) from (select id, alerts_sent, alerts_skipped, alerts_failed, prices_changed from public.price_update_log where id=27) r)
)::text as j;
