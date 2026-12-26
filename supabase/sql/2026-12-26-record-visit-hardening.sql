-- record_visit is the visitor counter's only write path and it is open to anon.
-- It used to accept any string of 8-64 characters from any caller, so anyone could grow
-- site_visits at will. It now accepts only the id the site itself generates
-- (app.js visitorId: "v" + 10+ lowercase base36 characters) and stops at 20,000 rows per
-- Cairo day, with a per-row view ceiling so a single id cannot be inflated forever.
create or replace function public.record_visit(p_visitor text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_day  date := (now() at time zone 'Africa/Cairo')::date;
  v_rows integer;
begin
  if p_visitor is null or p_visitor !~ '^v[a-z0-9]{10,40}$' then
    return;
  end if;

  select count(*) into v_rows from public.site_visits where day = v_day;
  if v_rows >= 20000 then
    return;
  end if;

  insert into public.site_visits (day, visitor_id, views, first_seen, last_seen)
  values (v_day, p_visitor, 1, now(), now())
  on conflict (day, visitor_id) do update
    set views = least(site_visits.views + 1, 1000),
        last_seen = now();
end
$function$;
