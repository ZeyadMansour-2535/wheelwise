#!/usr/bin/env python3
"""Build the new car rows for the missing-model batch (25 Dec 2026).

Reads the approved CSV and the ContactCars spec text pulled from each trim page,
and writes build/new-rows.json: one entry per CSV row, with the fields the site's
page generator reads. Nothing here touches the database.
"""
import csv, json, os, re, unicodedata

CSV = '/downloads/wheelwise-missing-models-0d1da680.csv'
SPECS = '/tmp/specs'
OUT = '/workspace/ww-new/build/new-rows.json'

# brand+model+year+trim -> the spec text file pulled from that trim's page
SPEC_FILES = {
    ('Fiat', 'E-Ulysee', '2026', 'Lounge'): 'fiat-e_ulysee_1286c9cf15c6.txt',
    ('Genesis', 'Electrified G80', '2027', 'Dynamic AWD'): 'genesis-electrified_g80_62adf0d087cd.txt',
    ('Genesis', 'Electrified G80', '2027', 'Advanced AWD'): 'genesis-electrified_g80_00161d6505e8.txt',
    ('Genesis', 'Electrified G80', '2027', 'Performance AWD'): 'genesis-electrified_g80_c844f469c545.txt',
    ('Kia', 'PV5', '2026', 'Elite'): 'kia-pv5_9416882617e7.txt',
    ('JMC', 'Boarding', '2026', 'Diesel 1.5'): 'jmc-boarding_3ce3103b2f57.txt',
    ('Rehigh', 'RH6', '2026', 'Nobel Version RWD'): 'rehigh-rh6_644bf0724762.txt',
    ('Rehigh', 'RH6', '2026', 'Luxury Version AWD'): 'rehigh-rh6_902908a82575.txt',
    ('Rehigh', 'RH8', '2026', 'Nobel Version RWD'): 'rehigh-rh8_3c54a09181f0.txt',
    ('Rehigh', 'RH8', '2026', 'Luxury Version AWD'): 'rehigh-rh8_1c950ceee63f.txt',
    ('Rely', 'R8', '2026', 'Standard'): 'rely-r8_89ab1977df9f.txt',
    ('Rely', 'R8', '2026', 'Comfort'): 'rely-r8_7bc5209d9105.txt',
    ('Riddara', 'RD6', '2027', 'ECON 63kWh 4x2 Standard Bed'): 'riddara-rd6_77fbb26ccd77.txt',
    ('Riddara', 'RD6', '2027', 'ECON 73kWh 4x4 Standard Bed'): 'riddara-rd6_dfa17be8c095.txt',
    ('Sandstorm', 'S24', '2026', 'Double Cab 4x4'): 'sandstorm-s24_61779051d5b0.txt',
}

# trim page URLs, same order as SPEC_FILES
TRIM_URLS = {
    'fiat-e_ulysee_1286c9cf15c6.txt': 'https://www.contactcars.com/en/new-cars/fiat-e_ulysee/1286c9cf15c6',
    'genesis-electrified_g80_62adf0d087cd.txt': 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/62adf0d087cd',
    'genesis-electrified_g80_00161d6505e8.txt': 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/00161d6505e8',
    'genesis-electrified_g80_c844f469c545.txt': 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/c844f469c545',
    'kia-pv5_9416882617e7.txt': 'https://www.contactcars.com/en/new-cars/kia-pv5/9416882617e7',
    'jmc-boarding_3ce3103b2f57.txt': 'https://www.contactcars.com/en/new-cars/jmc-boarding/3ce3103b2f57',
    'rehigh-rh6_644bf0724762.txt': 'https://www.contactcars.com/en/new-cars/rehigh-rh6/644bf0724762',
    'rehigh-rh6_902908a82575.txt': 'https://www.contactcars.com/en/new-cars/rehigh-rh6/902908a82575',
    'rehigh-rh8_3c54a09181f0.txt': 'https://www.contactcars.com/en/new-cars/rehigh-rh8/3c54a09181f0',
    'rehigh-rh8_1c950ceee63f.txt': 'https://www.contactcars.com/en/new-cars/rehigh-rh8/1c950ceee63f',
    'rely-r8_89ab1977df9f.txt': 'https://www.contactcars.com/en/new-cars/rely-r8/89ab1977df9f',
    'rely-r8_7bc5209d9105.txt': 'https://www.contactcars.com/en/new-cars/rely-r8/7bc5209d9105',
    'riddara-rd6_77fbb26ccd77.txt': 'https://www.contactcars.com/en/new-cars/riddara-rd6/77fbb26ccd77',
    'riddara-rd6_dfa17be8c095.txt': 'https://www.contactcars.com/en/new-cars/riddara-rd6/dfa17be8c095',
    'sandstorm-s24_61779051d5b0.txt': 'https://www.contactcars.com/en/new-cars/sandstorm-s24/61779051d5b0',
}

# body type for the market-only rows, taken from the model name where it is obvious
MARKET_BODY = {
    'Audi Q5': 'SUV', 'Audi Q4 e-tron': 'SUV', 'BMW i3': 'Sedan', 'BMW 750Li': 'Sedan',
    'BYD Destroyer 05': 'Sedan', 'BYD Seagull': 'Hatchback', 'Changan CS15': 'SUV',
    'Chevrolet Spark': 'Hatchback', 'Honda HR-V': 'SUV', 'Hyundai Avante': 'Sedan',
    'Hyundai Bayon': 'SUV', 'Hyundai Staria': 'MPV', 'JAC S2': 'SUV', 'Jeep Wrangler': 'SUV',
    'Kia Carens': 'MPV', 'Lexus LX600': 'SUV', 'Maserati Ghibli': 'Sedan',
    'Mercedes A 250e': 'Hatchback', 'Mercedes CLA 300': 'Sedan', 'Mitsubishi Lancer': 'Sedan',
    'Toyota Tamaraw': 'Pickup Truck', 'Volkswagen ID.7': 'Sedan', 'Zeekr 9X': 'SUV',
    'Tesla Model Y': 'SUV', 'Tesla Cybertruck': 'Pickup Truck', 'Xiaomi SU7': 'Sedan',
    'Xiaomi YU7': 'SUV', 'Dodge Charger': 'Sedan', 'Dodge Durango': 'SUV', 'GMC Terrain': 'SUV',
    'GMC Sierra': 'Pickup Truck', 'Ford Mustang': 'Coupe', 'Isuzu NPR': 'Truck',
    'Jaguar F-PACE': 'SUV', 'Lada Granta': 'Sedan', 'KYC V3': 'SUV', 'Foton View C2': 'Van',
    'LeapMotor C16': 'SUV', 'AITO M9': 'SUV',
}


def slugify(text):
    t = unicodedata.normalize('NFKD', text)
    t = re.sub(r'[^\w\s-]', '', t).strip().lower()
    return re.sub(r'[\s_-]+', '-', t)


def ar_digits_to_int(value):
    """ContactCars writes some numbers in Arabic-Indic digits (٣٧٠)."""
    table = {ord(c): str(i) for i, c in enumerate('٠١٢٣٤٥٦٧٨٩')}
    return value.translate(table)


LABELS = {
 'Vehicle Size Class','Body Style','Body Shape','Number of Doors','Doors Count','Number of Seats','Seats Count',
 'Rear Trunk Capacity (Liter)','Length (mm)','Width (mm)','Height (mm)','Wheelbase (mm)','Ground Clearance (mm)',
 'Curb Weight (KG)','Powertrain Type','Combined Maximum Power (HP @ RPM)','Maximum Power Output (hp)',
 'Combined Maximum Torque (N.m @ RPM)','Maximum Torque (Nm)','Fuel Tank Capacity (Litre)','Engine Type',
 'Engine Function','Drive Wheels','Cylinders','Engine Capacity (CC)','Engine Layout','Drivetrain','Drivetrain Type',
 'Transmission Type','Number of Gears','Battery capacity','Total Driving Range','Motor Power KW','Top Speed',
 'Acceleration 0-100 km/h','0-100 km/h','Electric Motor','Euro NCAP Results','Airbag Count','Battery Type',
 'Charging Port Type','Front Suspension Type','Rear Suspension Type','Front Brakes Type','Rear Brakes Type',
 'Front Tire Size','Rear Tire Size','Wheel Type','Front Wheel Size','Rear Wheel Size','Steering Type',
 'Power Steering Type','Seat Upholstery','Seat Upholestry','Trunk Capacity','Cargo Capacity','Fuel Type',
}


def spec_pairs(path):
    """The trim page prints a known label, then its value on the following line."""
    text = open(path, encoding='utf-8').read()
    start = text.find('Full Specifications')
    if start < 0:
        start = text.find('Specifications')
    lines = [l.strip() for l in text[start:].split('\n')]
    out = {}
    for i, line in enumerate(lines):
        if line in LABELS and i + 1 < len(lines):
            nxt = lines[i + 1].strip()
            if nxt and nxt not in LABELS:
                out.setdefault(line, nxt)
    return out


def num(value):
    if value is None:
        return None
    v = ar_digits_to_int(str(value))
    m = re.search(r'-?\d+(?:\.\d+)?', v.replace('٫', '.'))
    return float(m.group()) if m else None


def build_official(row):
    key = (row['brand'], row['model'], row['year'], row['trim'])
    fname = SPEC_FILES[key]
    p = spec_pairs(os.path.join(SPECS, fname))
    fuel_raw = p.get('Powertrain Type', '')
    electric = 'Electric' in fuel_raw
    fuel = 'Electric' if electric else ('Petrol' if 'Petrol' in fuel_raw else ('Diesel' if 'Diesel' in fuel_raw else fuel_raw or None))
    # Some pages label the block "ICE Powertrain" without a Powertrain Type row; an engine
    # capacity on the sheet means it burns fuel, and the only fuel those pages list is petrol.
    if not fuel and num(p.get('Engine Capacity (CC)')):
        fuel = 'Petrol'
    return {
        'slug': slugify('%s %s %s %s' % (row['brand'], row['model'], row['year'], row['trim'])),
        'make': row['brand'], 'model': row['model'], 'model_year': int(row['year']),
        'trim': row['trim'], 'price_egp': int(row['price_egp']),
        'tier': 'official',
        'body_type': p.get('Body Style'),
        'seats': int(num(p.get('Number of Seats'))) if num(p.get('Number of Seats')) else None,
        'doors': int(num(p.get('Number of Doors'))) if num(p.get('Number of Doors')) else None,
        'boot_litres': num(p.get('Rear Trunk Capacity (Liter)')),
        'length_mm': num(p.get('Length (mm)')), 'width_mm': num(p.get('Width (mm)')),
        'height_mm': num(p.get('Height (mm)')),
        'power_hp': num(p.get('Combined Maximum Power (HP @ RPM)') or p.get('Maximum Power Output (hp)')),
        'torque_nm': num(p.get('Combined Maximum Torque (N.m @ RPM)') or p.get('Maximum Torque (Nm)')),
        'transmission': p.get('Transmission Type'),
        'fuel_type': fuel,
        'engine_cc': num(p.get('Engine Capacity (CC)')),
        'drivetrain': p.get('Drivetrain Type'),
        'battery_kwh': num(p.get('Battery capacity')),
        'range_km': num(p.get('Total Driving Range')),
        'top_speed_kph': num(p.get('Top Speed')), 'accel_0_100_s': num(p.get('0-100')),
        'price_source_name': 'ContactCars', 'price_source_url': TRIM_URLS[fname],
        'price_checked_on': '2026-12-25',
        'spec_source_name': 'ContactCars', 'spec_source_url': TRIM_URLS[fname],
        'spec_checked_on': '2026-12-25',
        'contactcars_trim_url': TRIM_URLS[fname],
        'image': None,  # real ContactCars photos come from the trim page
    }


def build_market(row):
    key = '%s %s' % (row['brand'], row['model'])
    return {
        'slug': slugify('%s %s %s' % (row['brand'], row['model'], row['year'])),
        'make': row['brand'], 'model': row['model'], 'model_year': int(row['year']),
        'trim': None, 'price_egp': int(row['price_egp']),
        'tier': 'market',
        'body_type': MARKET_BODY.get(key),
        'price_source_name': 'ContactCars (market average)', 'price_source_url': row['source_url'],
        'price_checked_on': '2026-12-25',
        'spec_source_name': None, 'spec_source_url': None, 'spec_checked_on': None,
        'image': '/img/illustrative/%s.jpg' % slugify(key),
        'labels': {'price': 'market_average', 'specs': 'not_published', 'image': 'illustrative'},
    }


def main():
    rows = list(csv.DictReader(open(CSV, encoding='utf-8')))
    out = []
    for r in rows:
        out.append(build_official(r) if r['tier'] == 'official' else build_market(r))
    json.dump(out, open(OUT, 'w'), ensure_ascii=False, indent=1)
    off = [r for r in out if r['tier'] == 'official']
    mkt = [r for r in out if r['tier'] == 'market']
    print('wrote', OUT, '| official', len(off), '| market', len(mkt))
    for r in off:
        print('%-46s %-6s %s hp %s cc %s seats %s' % (r['slug'][:46], r['body_type'], r['power_hp'], r['engine_cc'], r['seats'], r['fuel_type']))


if __name__ == '__main__':
    main()
