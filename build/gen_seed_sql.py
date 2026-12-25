#!/usr/bin/env python3
"""Generate the seed SQL for the 59 missing models (25 Dec 2026).

Official trims: real ContactCars specs already parsed into build/new-rows.json, plus the
photo URLs pulled from each trim page (in /tmp/ph/<spec file>.json).
Market-only rows: name, year, price, body type, and the illustrative image stored in the repo.
"""
import json, os

ROWS = '/workspace/ww-new/build/new-rows.json'
PHOTOS = '/tmp/ph'
OUT = '/workspace/ww-new/supabase/sql/2026-12-25-missing-models.sql'
SITE = 'https://wheelwise.weblet.tech'

# official slug -> the spec file name used when the photos were pulled
SPEC_FILES = {
    'fiat-e-ulysee-2026-lounge': 'fiat-e_ulysee_1286c9cf15c6',
    'genesis-electrified-g80-2027-dynamic-awd': 'genesis-electrified_g80_62adf0d087cd',
    'genesis-electrified-g80-2027-advanced-awd': 'genesis-electrified_g80_00161d6505e8',
    'genesis-electrified-g80-2027-performance-awd': 'genesis-electrified_g80_c844f469c545',
    'kia-pv5-2026-elite': 'kia-pv5_9416882617e7',
    'jmc-boarding-2026-diesel-15': 'jmc-boarding_3ce3103b2f57',
    'rehigh-rh6-2026-nobel-version-rwd': 'rehigh-rh6_644bf0724762',
    'rehigh-rh6-2026-luxury-version-awd': 'rehigh-rh6_902908a82575',
    'rehigh-rh8-2026-nobel-version-rwd': 'rehigh-rh8_3c54a09181f0',
    'rehigh-rh8-2026-luxury-version-awd': 'rehigh-rh8_1c950ceee63f',
    'rely-r8-2026-standard': 'rely-r8_89ab1977df9f',
    'rely-r8-2026-comfort': 'rely-r8_7bc5209d9105',
    'riddara-rd6-2027-econ-63kwh-4x2-standard-bed': 'riddara-rd6_77fbb26ccd77',
    'riddara-rd6-2027-econ-73kwh-4x4-standard-bed': 'riddara-rd6_dfa17be8c095',
    'sandstorm-s24-2026-double-cab-4x4': 'sandstorm-s24_61779051d5b0',
}

COLS = ['slug', 'make', 'model', 'model_year', 'trim', 'price_egp', 'body_type', 'seats',
        'transmission', 'fuel_type', 'engine_cc', 'power_hp', 'torque_nm', 'length_mm',
        'width_mm', 'height_mm', 'boot_litres', 'price_source_name', 'price_source_url',
        'price_checked_on', 'spec_source_name', 'spec_source_url', 'spec_checked_on',
        'contactcars_trim_url']



BODY = {'Sedan': 'sedan', 'SUV': 'suv', 'Hatchback': 'hatchback', 'Coupe': 'coupe',
        'Pickup Truck': 'pickup', 'MPV': 'van', 'Van': 'van', 'Truck': 'van', 'Sports': 'sports'}
FUEL = {'Petrol': 'petrol', 'Electric': 'electric', 'Diesel': 'diesel', 'Hybrid': 'hybrid'}
TRANS = {'Single-Speed': 'single-speed', 'Manual': 'manual', 'Automatic': 'automatic',
         'CVT': 'cvt', 'DCT': 'dct'}


def norm(row):
    """The cars table checks these columns against a fixed lowercase vocabulary."""
    row = dict(row)
    row['body_type'] = BODY.get(row.get('body_type'), (row.get('body_type') or '').lower() or None)
    row['fuel_type'] = FUEL.get(row.get('fuel_type'), (row.get('fuel_type') or '').lower() or None)
    row['transmission'] = TRANS.get(row.get('transmission'), (row.get('transmission') or '').lower() or None)
    return row


def q(v):
    if v is None:
        return 'null'
    if isinstance(v, bool):
        return 'true' if v else 'false'
    if isinstance(v, (int, float)):
        return str(int(v)) if float(v).is_integer() else str(v)
    return "'" + str(v).replace("'", "''") + "'"


def main():
    rows = json.load(open(ROWS, encoding='utf-8'))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    out = [
        '-- WheelWise: the 59 missing models approved on 25 Dec 2026.',
        '-- 15 official trims with real ContactCars specs and photos, 44 market-only rows.',
        '-- Idempotent: cars are keyed by slug; images only go in when that car has none at that position.',
        'begin;', '',
    ]
    rows = [norm(r) for r in rows]
    for r in rows:
        vals = ', '.join(q(r.get(c)) for c in COLS)
        out.append('insert into public.cars (%s)' % ', '.join(COLS))
        out.append('values (%s)' % vals)
        out.append('on conflict (slug) do nothing;')
        out.append('')

    # images: official trims get their ContactCars photos, market rows get the illustrative one
    vals = []
    for r in rows:
        slug = r['slug']
        if r['tier'] == 'official':
            f = SPEC_FILES.get(slug)
            if not f:
                continue
            for i, url in enumerate(json.load(open(os.path.join(PHOTOS, f + '.json'))), 1):
                vals.append('(%s, %d, %s, %s, %s, date %s)' % (
                    q(slug), i, q(url), q(r['contactcars_trim_url']), q('contactcars.com'), q('2026-12-25')))
        else:
            # source_url records where the price came from; the image itself is ours, and the
            # page suppresses the credit line for an illustrative image.
            vals.append('(%s, 1, %s, %s, %s, date %s)' % (
                q(slug), q(SITE + r['image']), q(r.get('price_source_url') or SITE), q('illustrative'), q('2026-12-25')))
    out.append('insert into public.car_images (car_id, position, public_url, source_url, source_name, read_on)')
    out.append('select c.id, v.pos, v.url, v.src, v.name, v.read_on')
    out.append('from (values')
    out.append(',\n'.join(vals))
    out.append(') as v(slug, pos, url, src, name, read_on)')
    out.append('join public.cars c on c.slug = v.slug')
    out.append('where not exists (')
    out.append('  select 1 from public.car_images ci where ci.car_id = c.id and ci.position = v.pos')
    out.append(');')
    out.append('')
    out.append('commit;')
    open(OUT, 'w', encoding='utf-8').write('\n'.join(out) + '\n')
    print('wrote', OUT, os.path.getsize(OUT), 'bytes;', len(rows), 'cars,', len(vals), 'images')


if __name__ == '__main__':
    main()
