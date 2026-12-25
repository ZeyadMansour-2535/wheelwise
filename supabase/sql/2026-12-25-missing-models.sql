-- WheelWise: the 59 missing models approved on 25 Dec 2026.
-- 15 official trims with real ContactCars specs and photos, 44 market-only rows.
-- Idempotent: cars are keyed by slug; images only go in when that car has none at that position.
begin;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('fiat-e-ulysee-2026-lounge', 'Fiat', 'E-Ulysee', 2026, 'Lounge', 2790000, 'van', 6, 'single-speed', 'electric', null, 136, 270, 4956, 2010, 1890, 900, 'ContactCars', 'https://www.contactcars.com/en/new-cars/fiat-e_ulysee/1286c9cf15c6', '2026-12-25', 'ContactCars', 'https://www.contactcars.com/en/new-cars/fiat-e_ulysee/1286c9cf15c6', '2026-12-25', 'https://www.contactcars.com/en/new-cars/fiat-e_ulysee/1286c9cf15c6')
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('genesis-electrified-g80-2027-dynamic-awd', 'Genesis', 'Electrified G80', 2027, 'Dynamic AWD', 3500000, 'sedan', 5, 'single-speed', 'electric', null, 370, 700, 5135, 1925, 1480, null, 'ContactCars', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/62adf0d087cd', '2026-12-25', 'ContactCars', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/62adf0d087cd', '2026-12-25', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/62adf0d087cd')
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('genesis-electrified-g80-2027-advanced-awd', 'Genesis', 'Electrified G80', 2027, 'Advanced AWD', 4100000, 'sedan', 4, 'single-speed', 'electric', null, 370, 700, 5135, 1925, 1480, null, 'ContactCars', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/00161d6505e8', '2026-12-25', 'ContactCars', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/00161d6505e8', '2026-12-25', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/00161d6505e8')
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('genesis-electrified-g80-2027-performance-awd', 'Genesis', 'Electrified G80', 2027, 'Performance AWD', 4250000, 'sedan', 4, 'single-speed', 'electric', null, 370, 700, 5135, 1925, 1480, null, 'ContactCars', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/c844f469c545', '2026-12-25', 'ContactCars', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/c844f469c545', '2026-12-25', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/c844f469c545')
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('kia-pv5-2026-elite', 'Kia', 'PV5', 2026, 'Elite', 2550000, 'van', 7, null, 'electric', null, null, null, 4695, 1895, 1905, null, 'ContactCars', 'https://www.contactcars.com/en/new-cars/kia-pv5/9416882617e7', '2026-12-25', 'ContactCars', 'https://www.contactcars.com/en/new-cars/kia-pv5/9416882617e7', '2026-12-25', 'https://www.contactcars.com/en/new-cars/kia-pv5/9416882617e7')
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('jmc-boarding-2026-diesel-15', 'JMC', 'Boarding', 2026, 'Diesel 1.5', 735000, 'suv', 2, 'manual', 'petrol', 2771, 77, 172, 5012, 1690, 1645, 1342, 'ContactCars', 'https://www.contactcars.com/en/new-cars/jmc-boarding/3ce3103b2f57', '2026-12-25', 'ContactCars', 'https://www.contactcars.com/en/new-cars/jmc-boarding/3ce3103b2f57', '2026-12-25', 'https://www.contactcars.com/en/new-cars/jmc-boarding/3ce3103b2f57')
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('rehigh-rh6-2026-nobel-version-rwd', 'Rehigh', 'RH6', 2026, 'Nobel Version RWD', 2300000, 'suv', 5, 'single-speed', 'electric', null, 340, 400, 5270, 2000, 1500, 300, 'ContactCars', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/644bf0724762', '2026-12-25', 'ContactCars', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/644bf0724762', '2026-12-25', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/644bf0724762')
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('rehigh-rh6-2026-luxury-version-awd', 'Rehigh', 'RH6', 2026, 'Luxury Version AWD', 2600000, 'suv', 7, 'single-speed', 'electric', null, 680, 750, 5270, 2000, 1500, 240, 'ContactCars', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/902908a82575', '2026-12-25', 'ContactCars', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/902908a82575', '2026-12-25', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/902908a82575')
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('rehigh-rh8-2026-nobel-version-rwd', 'Rehigh', 'RH8', 2026, 'Nobel Version RWD', 2450000, 'suv', 7, 'single-speed', 'electric', null, 340, 400, 5230, 2015, 1760, 240, 'ContactCars', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/3c54a09181f0', '2026-12-25', 'ContactCars', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/3c54a09181f0', '2026-12-25', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/3c54a09181f0')
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('rehigh-rh8-2026-luxury-version-awd', 'Rehigh', 'RH8', 2026, 'Luxury Version AWD', 2750000, 'suv', 7, 'single-speed', 'electric', null, 680, 750, 5230, 2015, 1760, 240, 'ContactCars', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/1c950ceee63f', '2026-12-25', 'ContactCars', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/1c950ceee63f', '2026-12-25', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/1c950ceee63f')
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('rely-r8-2026-standard', 'Rely', 'R8', 2026, 'Standard', 2300000, 'pickup', 5, 'manual', 'petrol', 2400, 118, 230, 5370, 1960, 1915, null, 'ContactCars', 'https://www.contactcars.com/en/new-cars/rely-r8/89ab1977df9f', '2026-12-25', 'ContactCars', 'https://www.contactcars.com/en/new-cars/rely-r8/89ab1977df9f', '2026-12-25', 'https://www.contactcars.com/en/new-cars/rely-r8/89ab1977df9f')
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('rely-r8-2026-comfort', 'Rely', 'R8', 2026, 'Comfort', 2400000, 'pickup', 5, 'manual', 'petrol', 2400, 118, 230, 5370, 1960, 1915, null, 'ContactCars', 'https://www.contactcars.com/en/new-cars/rely-r8/7bc5209d9105', '2026-12-25', 'ContactCars', 'https://www.contactcars.com/en/new-cars/rely-r8/7bc5209d9105', '2026-12-25', 'https://www.contactcars.com/en/new-cars/rely-r8/7bc5209d9105')
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('riddara-rd6-2027-econ-63kwh-4x2-standard-bed', 'Riddara', 'RD6', 2027, 'ECON 63kWh 4x2 Standard Bed', 1990000, 'pickup', 5, 'single-speed', 'electric', null, 241, 309, 5260, 1900, 1865, 1115, 'ContactCars', 'https://www.contactcars.com/en/new-cars/riddara-rd6/77fbb26ccd77', '2026-12-25', 'ContactCars', 'https://www.contactcars.com/en/new-cars/riddara-rd6/77fbb26ccd77', '2026-12-25', 'https://www.contactcars.com/en/new-cars/riddara-rd6/77fbb26ccd77')
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('riddara-rd6-2027-econ-73kwh-4x4-standard-bed', 'Riddara', 'RD6', 2027, 'ECON 73kWh 4x4 Standard Bed', 2350000, 'pickup', 5, 'single-speed', 'electric', null, 375, 485, 5260, 1900, 1865, 1115, 'ContactCars', 'https://www.contactcars.com/en/new-cars/riddara-rd6/dfa17be8c095', '2026-12-25', 'ContactCars', 'https://www.contactcars.com/en/new-cars/riddara-rd6/dfa17be8c095', '2026-12-25', 'https://www.contactcars.com/en/new-cars/riddara-rd6/dfa17be8c095')
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('sandstorm-s24-2026-double-cab-4x4', 'Sandstorm', 'S24', 2026, 'Double Cab 4x4', 1990000, 'pickup', 5, 'manual', 'petrol', 2400, 134, 200, 5219, 1870, 1844, null, 'ContactCars', 'https://www.contactcars.com/en/new-cars/sandstorm-s24/61779051d5b0', '2026-12-25', 'ContactCars', 'https://www.contactcars.com/en/new-cars/sandstorm-s24/61779051d5b0', '2026-12-25', 'https://www.contactcars.com/en/new-cars/sandstorm-s24/61779051d5b0')
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('audi-q5-2025', 'Audi', 'Q5', 2025, null, 3160000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/audi', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('audi-q4-e-tron-2025', 'Audi', 'Q4 e-tron', 2025, null, 2060000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/audi', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('bmw-i3-2027', 'BMW', 'i3', 2027, null, 4080000, 'sedan', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/bmw', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('bmw-750li-2022', 'BMW', '750Li', 2022, null, 9000000, 'sedan', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/bmw', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('byd-destroyer-05-2026', 'BYD', 'Destroyer 05', 2026, null, 1180000, 'sedan', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/byd', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('byd-seagull-2024', 'BYD', 'Seagull', 2024, null, 600000, 'hatchback', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/byd', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('byd-seagull-2025', 'BYD', 'Seagull', 2025, null, 900000, 'hatchback', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/byd', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('changan-cs15-2026', 'Changan', 'CS15', 2026, null, 840000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/changan', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('chevrolet-spark-2026', 'Chevrolet', 'Spark', 2026, null, 960000, 'hatchback', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/chevrolet', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('honda-hr-v-2024', 'Honda', 'HR-V', 2024, null, 1800000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/honda', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('hyundai-avante-2023', 'Hyundai', 'Avante', 2023, null, 1400000, 'sedan', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/hyundai', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('hyundai-bayon-2022', 'Hyundai', 'Bayon', 2022, null, 860000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/hyundai', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('hyundai-staria-2025', 'Hyundai', 'Staria', 2025, null, 2500000, 'van', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/hyundai', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('jac-s2-2027', 'JAC', 'S2', 2027, null, 820000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/jac', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('jeep-wrangler-2023', 'Jeep', 'Wrangler', 2023, null, 4960000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/jeep', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('kia-carens-2026', 'Kia', 'Carens', 2026, null, 1180000, 'van', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/kia', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('lexus-lx600-2025', 'Lexus', 'LX600', 2025, null, 12000000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/lexus', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('maserati-ghibli-2025', 'Maserati', 'Ghibli', 2025, null, 5200000, 'sedan', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/maserati', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('mercedes-a-250e-2023', 'Mercedes', 'A 250e', 2023, null, 2460000, 'hatchback', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/mercedes', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('mercedes-cla-300-2025', 'Mercedes', 'CLA 300', 2025, null, 3060000, 'sedan', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/mercedes', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('mitsubishi-lancer-2022', 'Mitsubishi', 'Lancer', 2022, null, 860000, 'sedan', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/mitsubishi', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('toyota-tamaraw-2025', 'Toyota', 'Tamaraw', 2025, null, 1760000, 'pickup', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/toyota', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('volkswagen-id7-2024', 'Volkswagen', 'ID.7', 2024, null, 1960000, 'sedan', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/volkswagen', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('zeekr-9x-2026', 'Zeekr', '9X', 2026, null, 2800000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/zeekr', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('tesla-model-y-2026', 'Tesla', 'Model Y', 2026, null, 2260000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/tesla', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('tesla-model-y-2027', 'Tesla', 'Model Y', 2027, null, 3660000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/tesla', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('tesla-cybertruck-2024', 'Tesla', 'Cybertruck', 2024, null, 8260000, 'pickup', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/tesla', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('tesla-cybertruck-2025', 'Tesla', 'Cybertruck', 2025, null, 15900000, 'pickup', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/tesla', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('xiaomi-su7-2025', 'Xiaomi', 'SU7', 2025, null, 2960000, 'sedan', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/xiaomi', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('xiaomi-su7-2026', 'Xiaomi', 'SU7', 2026, null, 2540000, 'sedan', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/xiaomi', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('xiaomi-yu7-2027', 'Xiaomi', 'YU7', 2027, null, 3640000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/xiaomi', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('dodge-charger-2025', 'Dodge', 'Charger', 2025, null, 4900000, 'sedan', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/dodge', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('dodge-charger-2026', 'Dodge', 'Charger', 2026, null, 3980000, 'sedan', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/dodge', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('dodge-durango-2024', 'Dodge', 'Durango', 2024, null, 7500000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/dodge', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('gmc-terrain-2027', 'GMC', 'Terrain', 2027, null, 2100000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/gmc', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('gmc-sierra-2026', 'GMC', 'Sierra', 2026, null, 4080000, 'pickup', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/gmc', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('ford-mustang-2024', 'Ford', 'Mustang', 2024, null, 8200000, 'coupe', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/ford', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('isuzu-npr-2026', 'Isuzu', 'NPR', 2026, null, 1320000, 'van', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/isuzu', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('jaguar-f-pace-2024', 'Jaguar', 'F-PACE', 2024, null, 4500000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/jaguar', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('lada-granta-2026', 'Lada', 'Granta', 2026, null, 1260000, 'sedan', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/lada', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('kyc-v3-2027', 'KYC', 'V3', 2027, null, 760000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/kyc', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('foton-view-c2-2026', 'Foton', 'View C2', 2026, null, 900000, 'van', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/foton', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('leapmotor-c16-2025', 'LeapMotor', 'C16', 2025, null, 1600000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/leapmotor', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.cars (slug, make, model, model_year, trim, price_egp, body_type, seats, transmission, fuel_type, engine_cc, power_hp, torque_nm, length_mm, width_mm, height_mm, boot_litres, price_source_name, price_source_url, price_checked_on, spec_source_name, spec_source_url, spec_checked_on, contactcars_trim_url)
values ('aito-m9-2024', 'AITO', 'M9', 2024, null, 4220000, 'suv', null, null, null, null, null, null, null, null, null, null, 'ContactCars (market average)', 'https://www.contactcars.com/en/new-cars/aito', '2026-12-25', null, null, null, null)
on conflict (slug) do nothing;

insert into public.car_images (car_id, position, public_url, source_url, source_name, read_on)
select c.id, v.pos, v.url, v.src, v.name, v.read_on
from (values
('fiat-e-ulysee-2026-lounge', 1, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/864921461964_3ae0876e-98fe-44fa-8862-f18e6eff776c.jpeg', 'https://www.contactcars.com/en/new-cars/fiat-e_ulysee/1286c9cf15c6', 'contactcars.com', date '2026-12-25'),
('fiat-e-ulysee-2026-lounge', 2, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/864921461964_de9f97c2-6023-4915-b46d-c7e3e87f9cf8.jpeg', 'https://www.contactcars.com/en/new-cars/fiat-e_ulysee/1286c9cf15c6', 'contactcars.com', date '2026-12-25'),
('fiat-e-ulysee-2026-lounge', 3, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/864921461964_fa09c118-9111-4504-bf64-3e6c2a55daab.jpeg', 'https://www.contactcars.com/en/new-cars/fiat-e_ulysee/1286c9cf15c6', 'contactcars.com', date '2026-12-25'),
('fiat-e-ulysee-2026-lounge', 4, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/864921461964_118dc604-4684-4277-b1bb-58e9c89aa6f5.jpeg', 'https://www.contactcars.com/en/new-cars/fiat-e_ulysee/1286c9cf15c6', 'contactcars.com', date '2026-12-25'),
('fiat-e-ulysee-2026-lounge', 5, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/864921461964_404f8727-9532-40da-ba5b-fadd952972cd.jpeg', 'https://www.contactcars.com/en/new-cars/fiat-e_ulysee/1286c9cf15c6', 'contactcars.com', date '2026-12-25'),
('fiat-e-ulysee-2026-lounge', 6, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/864921461964_d17e38d4-3402-4879-bbd1-db8cd4138fee.jpeg', 'https://www.contactcars.com/en/new-cars/fiat-e_ulysee/1286c9cf15c6', 'contactcars.com', date '2026-12-25'),
('genesis-electrified-g80-2027-dynamic-awd', 1, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/f33f4fcedd32_f71ed925-08e7-4b4f-a008-e54a0fc89e2c.jpeg', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/62adf0d087cd', 'contactcars.com', date '2026-12-25'),
('genesis-electrified-g80-2027-dynamic-awd', 2, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/f33f4fcedd32_e82b604b-1384-4aa0-8af1-ae01bf54ff01.jpeg', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/62adf0d087cd', 'contactcars.com', date '2026-12-25'),
('genesis-electrified-g80-2027-dynamic-awd', 3, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/f33f4fcedd32_dae99e2d-38c1-49a8-8753-ef9e89dcf2a1.jpeg', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/62adf0d087cd', 'contactcars.com', date '2026-12-25'),
('genesis-electrified-g80-2027-dynamic-awd', 4, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/f33f4fcedd32_0d9a7af1-b3f7-498a-8f97-c66609200450.jpeg', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/62adf0d087cd', 'contactcars.com', date '2026-12-25'),
('genesis-electrified-g80-2027-dynamic-awd', 5, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/f33f4fcedd32_fa131873-ca3b-4874-8693-845d74aa705c.jpeg', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/62adf0d087cd', 'contactcars.com', date '2026-12-25'),
('genesis-electrified-g80-2027-dynamic-awd', 6, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/f33f4fcedd32_afec2892-8d8a-4196-914c-9fc7f74701e2.jpeg', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/62adf0d087cd', 'contactcars.com', date '2026-12-25'),
('genesis-electrified-g80-2027-advanced-awd', 1, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/f33f4fcedd32_075ec274-4dfa-43cc-a8c6-fb9fbb1f2f67.jpeg', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/00161d6505e8', 'contactcars.com', date '2026-12-25'),
('genesis-electrified-g80-2027-advanced-awd', 2, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/8437b5c402c7_750cc1bb-2792-4ea9-8756-60b4f87e2d19.jpeg', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/00161d6505e8', 'contactcars.com', date '2026-12-25'),
('genesis-electrified-g80-2027-performance-awd', 1, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/8437b5c402c7_0ad381fa-9c52-4616-9457-cfbcb294552b.jpeg', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/c844f469c545', 'contactcars.com', date '2026-12-25'),
('genesis-electrified-g80-2027-performance-awd', 2, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/8437b5c402c7_102cda65-97a6-4311-b58d-73d808642728.jpeg', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/c844f469c545', 'contactcars.com', date '2026-12-25'),
('genesis-electrified-g80-2027-performance-awd', 3, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/8437b5c402c7_8c6587bc-4f52-45ff-95ba-c0bb36593489.jpeg', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/c844f469c545', 'contactcars.com', date '2026-12-25'),
('genesis-electrified-g80-2027-performance-awd', 4, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/8437b5c402c7_f9a045fc-f87c-405b-bb08-8b089242776d.jpeg', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/c844f469c545', 'contactcars.com', date '2026-12-25'),
('genesis-electrified-g80-2027-performance-awd', 5, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/8437b5c402c7_ea594335-c29a-4196-bb6c-05f9978bc968.jpeg', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/c844f469c545', 'contactcars.com', date '2026-12-25'),
('genesis-electrified-g80-2027-performance-awd', 6, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/8437b5c402c7_0f2683fd-6214-4d8c-a44f-67788f013a7d.jpeg', 'https://www.contactcars.com/en/new-cars/genesis-electrified_g80/c844f469c545', 'contactcars.com', date '2026-12-25'),
('kia-pv5-2026-elite', 1, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/d215b1dae475_a2eb98ae-fe30-4b6f-91e7-c6f73867f5d4.jpeg', 'https://www.contactcars.com/en/new-cars/kia-pv5/9416882617e7', 'contactcars.com', date '2026-12-25'),
('kia-pv5-2026-elite', 2, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/d215b1dae475_47b768ad-0e53-4e56-a6ad-61e7ea974ff1.jpeg', 'https://www.contactcars.com/en/new-cars/kia-pv5/9416882617e7', 'contactcars.com', date '2026-12-25'),
('kia-pv5-2026-elite', 3, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/d215b1dae475_570642f2-a103-4644-b440-fcdb73f4b96e.jpeg', 'https://www.contactcars.com/en/new-cars/kia-pv5/9416882617e7', 'contactcars.com', date '2026-12-25'),
('kia-pv5-2026-elite', 4, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/d215b1dae475_b0e98d82-1d13-4fd3-b2cb-3075fd7b07c6.jpeg', 'https://www.contactcars.com/en/new-cars/kia-pv5/9416882617e7', 'contactcars.com', date '2026-12-25'),
('kia-pv5-2026-elite', 5, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/d215b1dae475_30bcf20c-4ddc-462e-8505-5988a5a8fc09.jpeg', 'https://www.contactcars.com/en/new-cars/kia-pv5/9416882617e7', 'contactcars.com', date '2026-12-25'),
('kia-pv5-2026-elite', 6, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/d215b1dae475_936f4017-e983-410f-b034-c6c7346cc4d6.jpeg', 'https://www.contactcars.com/en/new-cars/kia-pv5/9416882617e7', 'contactcars.com', date '2026-12-25'),
('jmc-boarding-2026-diesel-15', 1, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/d909509ceae1_6f8d291c-7b82-4dfa-a9c9-f3ac1c06e650.jpeg', 'https://www.contactcars.com/en/new-cars/jmc-boarding/3ce3103b2f57', 'contactcars.com', date '2026-12-25'),
('jmc-boarding-2026-diesel-15', 2, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/d909509ceae1_77db4796-d3e9-4155-ba84-6f4760b0f042.jpeg', 'https://www.contactcars.com/en/new-cars/jmc-boarding/3ce3103b2f57', 'contactcars.com', date '2026-12-25'),
('jmc-boarding-2026-diesel-15', 3, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/d909509ceae1_e8bd45cb-06b3-4378-b804-ef5bea5e7ae9.jpeg', 'https://www.contactcars.com/en/new-cars/jmc-boarding/3ce3103b2f57', 'contactcars.com', date '2026-12-25'),
('jmc-boarding-2026-diesel-15', 4, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/d909509ceae1_a48f5207-269b-4949-a0c6-4449fded011e.jpeg', 'https://www.contactcars.com/en/new-cars/jmc-boarding/3ce3103b2f57', 'contactcars.com', date '2026-12-25'),
('rehigh-rh6-2026-nobel-version-rwd', 1, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/d5eaf4c909c4_e4baa4f0-5105-461f-87b8-59fe6f81513d.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/644bf0724762', 'contactcars.com', date '2026-12-25'),
('rehigh-rh6-2026-nobel-version-rwd', 2, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/d5eaf4c909c4_3f2d8b26-ef7e-4fac-aada-518193967f26.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/644bf0724762', 'contactcars.com', date '2026-12-25'),
('rehigh-rh6-2026-nobel-version-rwd', 3, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/d5eaf4c909c4_de209590-bbd0-4b0a-9fcb-23932795aaf6.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/644bf0724762', 'contactcars.com', date '2026-12-25'),
('rehigh-rh6-2026-nobel-version-rwd', 4, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/d5eaf4c909c4_1b514afa-6317-4b87-a4ef-81c25a06d53f.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/644bf0724762', 'contactcars.com', date '2026-12-25'),
('rehigh-rh6-2026-nobel-version-rwd', 5, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/d5eaf4c909c4_ef112d7f-da4c-412f-a5e1-374ea4547880.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/644bf0724762', 'contactcars.com', date '2026-12-25'),
('rehigh-rh6-2026-nobel-version-rwd', 6, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/d5eaf4c909c4_290ccac0-c669-43e1-ac59-6b6ae4424f6e.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/644bf0724762', 'contactcars.com', date '2026-12-25'),
('rehigh-rh6-2026-luxury-version-awd', 1, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/a488a8eaf3e5_26d8d4c6-bc76-4034-b4b4-e78a170e9162.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/902908a82575', 'contactcars.com', date '2026-12-25'),
('rehigh-rh6-2026-luxury-version-awd', 2, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/a488a8eaf3e5_e294eca7-8acd-4d22-afc9-3d10d15577a0.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/902908a82575', 'contactcars.com', date '2026-12-25'),
('rehigh-rh6-2026-luxury-version-awd', 3, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/a488a8eaf3e5_b79fb695-2032-40db-a68d-fce4b0298264.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/902908a82575', 'contactcars.com', date '2026-12-25'),
('rehigh-rh6-2026-luxury-version-awd', 4, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/a488a8eaf3e5_ad72d454-2b9e-42d6-829c-ad2450cd4e20.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/902908a82575', 'contactcars.com', date '2026-12-25'),
('rehigh-rh6-2026-luxury-version-awd', 5, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/a488a8eaf3e5_47256a6d-11ed-42ea-9ab4-6c54a362f187.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/902908a82575', 'contactcars.com', date '2026-12-25'),
('rehigh-rh6-2026-luxury-version-awd', 6, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/a488a8eaf3e5_a4fab023-d2b6-45df-91bd-590596d05407.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh6/902908a82575', 'contactcars.com', date '2026-12-25'),
('rehigh-rh8-2026-nobel-version-rwd', 1, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/04a9101cd1d4_f71f2117-eef0-4299-9d6e-3ef7221d5e68.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/3c54a09181f0', 'contactcars.com', date '2026-12-25'),
('rehigh-rh8-2026-nobel-version-rwd', 2, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/04a9101cd1d4_0082f025-2161-4222-b488-a27762c2c6d3.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/3c54a09181f0', 'contactcars.com', date '2026-12-25'),
('rehigh-rh8-2026-nobel-version-rwd', 3, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/04a9101cd1d4_740c591d-04d6-4257-b84c-0b312080c256.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/3c54a09181f0', 'contactcars.com', date '2026-12-25'),
('rehigh-rh8-2026-nobel-version-rwd', 4, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/04a9101cd1d4_cbb03f69-cd65-4b53-822d-866374123655.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/3c54a09181f0', 'contactcars.com', date '2026-12-25'),
('rehigh-rh8-2026-nobel-version-rwd', 5, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/04a9101cd1d4_20a3db59-fb66-49b4-8751-743f91db1a7a.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/3c54a09181f0', 'contactcars.com', date '2026-12-25'),
('rehigh-rh8-2026-nobel-version-rwd', 6, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/04a9101cd1d4_ba5006c9-6ea2-4bf7-9e90-229d3b585cf2.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/3c54a09181f0', 'contactcars.com', date '2026-12-25'),
('rehigh-rh8-2026-luxury-version-awd', 1, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/7c50329efca8_406952df-5ade-4e5c-bae6-2220e998dcf2.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/1c950ceee63f', 'contactcars.com', date '2026-12-25'),
('rehigh-rh8-2026-luxury-version-awd', 2, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/7c50329efca8_a15a5147-50dd-429f-ab77-f3507d07120b.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/1c950ceee63f', 'contactcars.com', date '2026-12-25'),
('rehigh-rh8-2026-luxury-version-awd', 3, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/7c50329efca8_13034885-0fa8-4537-988d-73140467c445.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/1c950ceee63f', 'contactcars.com', date '2026-12-25'),
('rehigh-rh8-2026-luxury-version-awd', 4, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/7c50329efca8_d8d39e9f-017c-4fdd-8162-bb063ca7b2e0.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/1c950ceee63f', 'contactcars.com', date '2026-12-25'),
('rehigh-rh8-2026-luxury-version-awd', 5, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/7c50329efca8_4fdea7ad-58a1-4830-9ec5-e8c71e0af2dd.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/1c950ceee63f', 'contactcars.com', date '2026-12-25'),
('rehigh-rh8-2026-luxury-version-awd', 6, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/7c50329efca8_4a4c9d9d-46ee-4f74-b5ce-9812da9de542.jpeg', 'https://www.contactcars.com/en/new-cars/rehigh-rh8/1c950ceee63f', 'contactcars.com', date '2026-12-25'),
('rely-r8-2026-standard', 1, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/cce513aac59d_5755cef6-8bb5-4e6b-977f-fe38521fde28.jpeg', 'https://www.contactcars.com/en/new-cars/rely-r8/89ab1977df9f', 'contactcars.com', date '2026-12-25'),
('rely-r8-2026-standard', 2, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/cce513aac59d_13858230-da4f-4d55-8a7e-d7eebf035f3d.jpeg', 'https://www.contactcars.com/en/new-cars/rely-r8/89ab1977df9f', 'contactcars.com', date '2026-12-25'),
('rely-r8-2026-standard', 3, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/cce513aac59d_76c384ec-2601-4223-818b-5bb9a408db62.jpeg', 'https://www.contactcars.com/en/new-cars/rely-r8/89ab1977df9f', 'contactcars.com', date '2026-12-25'),
('rely-r8-2026-standard', 4, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/cce513aac59d_74a34949-b619-4183-a9c2-fb744c49bb19.jpeg', 'https://www.contactcars.com/en/new-cars/rely-r8/89ab1977df9f', 'contactcars.com', date '2026-12-25'),
('rely-r8-2026-standard', 5, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/cce513aac59d_7c32227c-0f45-4bbc-b670-fbf77b84a1b5.jpeg', 'https://www.contactcars.com/en/new-cars/rely-r8/89ab1977df9f', 'contactcars.com', date '2026-12-25'),
('rely-r8-2026-standard', 6, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/cce513aac59d_3fac0364-8f47-4208-9714-a11572e9cbdf.jpeg', 'https://www.contactcars.com/en/new-cars/rely-r8/89ab1977df9f', 'contactcars.com', date '2026-12-25'),
('rely-r8-2026-comfort', 1, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/251c7396c1d3_8380ae56-06df-406d-a5bb-20ed801b3cbb.jpeg', 'https://www.contactcars.com/en/new-cars/rely-r8/7bc5209d9105', 'contactcars.com', date '2026-12-25'),
('rely-r8-2026-comfort', 2, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/251c7396c1d3_595d4ce0-b3b6-499b-897b-bbb2842a6629.jpeg', 'https://www.contactcars.com/en/new-cars/rely-r8/7bc5209d9105', 'contactcars.com', date '2026-12-25'),
('rely-r8-2026-comfort', 3, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/251c7396c1d3_c43769e1-566d-47a7-9133-057e375744f0.jpeg', 'https://www.contactcars.com/en/new-cars/rely-r8/7bc5209d9105', 'contactcars.com', date '2026-12-25'),
('rely-r8-2026-comfort', 4, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/251c7396c1d3_79a46e7a-49dd-448d-837a-1444e6bc654c.jpeg', 'https://www.contactcars.com/en/new-cars/rely-r8/7bc5209d9105', 'contactcars.com', date '2026-12-25'),
('rely-r8-2026-comfort', 5, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/251c7396c1d3_41938f58-2981-4dbc-9093-a57b02fb6cbb.jpeg', 'https://www.contactcars.com/en/new-cars/rely-r8/7bc5209d9105', 'contactcars.com', date '2026-12-25'),
('rely-r8-2026-comfort', 6, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/251c7396c1d3_eba56142-a1aa-4151-b6df-0db015dab757.jpeg', 'https://www.contactcars.com/en/new-cars/rely-r8/7bc5209d9105', 'contactcars.com', date '2026-12-25'),
('riddara-rd6-2027-econ-63kwh-4x2-standard-bed', 1, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/a9f84cd2eae5_5305062c-075d-4952-b08b-d323512e4ef9.jpeg', 'https://www.contactcars.com/en/new-cars/riddara-rd6/77fbb26ccd77', 'contactcars.com', date '2026-12-25'),
('riddara-rd6-2027-econ-63kwh-4x2-standard-bed', 2, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/a9f84cd2eae5_e4efb16e-b304-4ac9-bdfe-85afea7010a3.jpeg', 'https://www.contactcars.com/en/new-cars/riddara-rd6/77fbb26ccd77', 'contactcars.com', date '2026-12-25'),
('riddara-rd6-2027-econ-63kwh-4x2-standard-bed', 3, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/a9f84cd2eae5_cab4ec62-5db0-4f3c-ae75-83a84830c16f.jpeg', 'https://www.contactcars.com/en/new-cars/riddara-rd6/77fbb26ccd77', 'contactcars.com', date '2026-12-25'),
('riddara-rd6-2027-econ-63kwh-4x2-standard-bed', 4, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/a9f84cd2eae5_0d00db83-dd8b-4206-aaf7-c5bfbf504fcf.jpeg', 'https://www.contactcars.com/en/new-cars/riddara-rd6/77fbb26ccd77', 'contactcars.com', date '2026-12-25'),
('riddara-rd6-2027-econ-63kwh-4x2-standard-bed', 5, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/a9f84cd2eae5_cf246bf3-d8c6-4692-8ceb-f60c76636cc5.jpeg', 'https://www.contactcars.com/en/new-cars/riddara-rd6/77fbb26ccd77', 'contactcars.com', date '2026-12-25'),
('riddara-rd6-2027-econ-63kwh-4x2-standard-bed', 6, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/a9f84cd2eae5_ecbd3481-dca2-4ca3-9676-1897cebd94e5.jpeg', 'https://www.contactcars.com/en/new-cars/riddara-rd6/77fbb26ccd77', 'contactcars.com', date '2026-12-25'),
('riddara-rd6-2027-econ-73kwh-4x4-standard-bed', 1, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/0f9f1ca6cd8d_f2129c65-c36f-4729-a70c-4605044c66b9.jpeg', 'https://www.contactcars.com/en/new-cars/riddara-rd6/dfa17be8c095', 'contactcars.com', date '2026-12-25'),
('riddara-rd6-2027-econ-73kwh-4x4-standard-bed', 2, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/0f9f1ca6cd8d_392b0dea-b566-41d7-9522-028f98a52ac6.jpeg', 'https://www.contactcars.com/en/new-cars/riddara-rd6/dfa17be8c095', 'contactcars.com', date '2026-12-25'),
('riddara-rd6-2027-econ-73kwh-4x4-standard-bed', 3, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/0f9f1ca6cd8d_3c7bea39-6c5e-4750-a57d-24d5e3f72a41.jpeg', 'https://www.contactcars.com/en/new-cars/riddara-rd6/dfa17be8c095', 'contactcars.com', date '2026-12-25'),
('riddara-rd6-2027-econ-73kwh-4x4-standard-bed', 4, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/0f9f1ca6cd8d_0b4f43af-b5c7-4489-87f0-e6cc24f73715.jpeg', 'https://www.contactcars.com/en/new-cars/riddara-rd6/dfa17be8c095', 'contactcars.com', date '2026-12-25'),
('riddara-rd6-2027-econ-73kwh-4x4-standard-bed', 5, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/0f9f1ca6cd8d_828a23a0-d49a-4722-9233-72180ec689ae.jpeg', 'https://www.contactcars.com/en/new-cars/riddara-rd6/dfa17be8c095', 'contactcars.com', date '2026-12-25'),
('riddara-rd6-2027-econ-73kwh-4x4-standard-bed', 6, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/0f9f1ca6cd8d_79bc3129-9d6c-4157-bcf1-570a9a91d71d.jpeg', 'https://www.contactcars.com/en/new-cars/riddara-rd6/dfa17be8c095', 'contactcars.com', date '2026-12-25'),
('sandstorm-s24-2026-double-cab-4x4', 1, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/4422c81c8a99_b96de4bf-c54d-4687-a538-ef58d0623fe8.jpeg', 'https://www.contactcars.com/en/new-cars/sandstorm-s24/61779051d5b0', 'contactcars.com', date '2026-12-25'),
('sandstorm-s24-2026-double-cab-4x4', 2, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/4422c81c8a99_e07c1fd9-d64d-4cc2-9974-1031e13e45bd.jpeg', 'https://www.contactcars.com/en/new-cars/sandstorm-s24/61779051d5b0', 'contactcars.com', date '2026-12-25'),
('sandstorm-s24-2026-double-cab-4x4', 3, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/4422c81c8a99_46ab1050-ccdd-4888-a07a-f14e81cf52b9.jpeg', 'https://www.contactcars.com/en/new-cars/sandstorm-s24/61779051d5b0', 'contactcars.com', date '2026-12-25'),
('sandstorm-s24-2026-double-cab-4x4', 4, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/4422c81c8a99_a332d201-ca31-4417-8a6c-0402858841b3.jpeg', 'https://www.contactcars.com/en/new-cars/sandstorm-s24/61779051d5b0', 'contactcars.com', date '2026-12-25'),
('sandstorm-s24-2026-double-cab-4x4', 5, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/4422c81c8a99_0935b104-bbdc-454c-9bd0-8b54c37835db.jpeg', 'https://www.contactcars.com/en/new-cars/sandstorm-s24/61779051d5b0', 'contactcars.com', date '2026-12-25'),
('sandstorm-s24-2026-double-cab-4x4', 6, 'https://contactcars.fra1.cdn.digitaloceanspaces.com/contactcars-production/Images/Large/Engines/4422c81c8a99_e9e0a4ac-3389-4604-b31a-a8cba27f91bb.jpeg', 'https://www.contactcars.com/en/new-cars/sandstorm-s24/61779051d5b0', 'contactcars.com', date '2026-12-25'),
('audi-q5-2025', 1, 'https://wheelwise.weblet.tech/img/illustrative/audi-q5.jpg', 'https://www.contactcars.com/en/new-cars/audi', 'illustrative', date '2026-12-25'),
('audi-q4-e-tron-2025', 1, 'https://wheelwise.weblet.tech/img/illustrative/audi-q4-e-tron.jpg', 'https://www.contactcars.com/en/new-cars/audi', 'illustrative', date '2026-12-25'),
('bmw-i3-2027', 1, 'https://wheelwise.weblet.tech/img/illustrative/bmw-i3.jpg', 'https://www.contactcars.com/en/new-cars/bmw', 'illustrative', date '2026-12-25'),
('bmw-750li-2022', 1, 'https://wheelwise.weblet.tech/img/illustrative/bmw-750li.jpg', 'https://www.contactcars.com/en/new-cars/bmw', 'illustrative', date '2026-12-25'),
('byd-destroyer-05-2026', 1, 'https://wheelwise.weblet.tech/img/illustrative/byd-destroyer-05.jpg', 'https://www.contactcars.com/en/new-cars/byd', 'illustrative', date '2026-12-25'),
('byd-seagull-2024', 1, 'https://wheelwise.weblet.tech/img/illustrative/byd-seagull.jpg', 'https://www.contactcars.com/en/new-cars/byd', 'illustrative', date '2026-12-25'),
('byd-seagull-2025', 1, 'https://wheelwise.weblet.tech/img/illustrative/byd-seagull.jpg', 'https://www.contactcars.com/en/new-cars/byd', 'illustrative', date '2026-12-25'),
('changan-cs15-2026', 1, 'https://wheelwise.weblet.tech/img/illustrative/changan-cs15.jpg', 'https://www.contactcars.com/en/new-cars/changan', 'illustrative', date '2026-12-25'),
('chevrolet-spark-2026', 1, 'https://wheelwise.weblet.tech/img/illustrative/chevrolet-spark.jpg', 'https://www.contactcars.com/en/new-cars/chevrolet', 'illustrative', date '2026-12-25'),
('honda-hr-v-2024', 1, 'https://wheelwise.weblet.tech/img/illustrative/honda-hr-v.jpg', 'https://www.contactcars.com/en/new-cars/honda', 'illustrative', date '2026-12-25'),
('hyundai-avante-2023', 1, 'https://wheelwise.weblet.tech/img/illustrative/hyundai-avante.jpg', 'https://www.contactcars.com/en/new-cars/hyundai', 'illustrative', date '2026-12-25'),
('hyundai-bayon-2022', 1, 'https://wheelwise.weblet.tech/img/illustrative/hyundai-bayon.jpg', 'https://www.contactcars.com/en/new-cars/hyundai', 'illustrative', date '2026-12-25'),
('hyundai-staria-2025', 1, 'https://wheelwise.weblet.tech/img/illustrative/hyundai-staria.jpg', 'https://www.contactcars.com/en/new-cars/hyundai', 'illustrative', date '2026-12-25'),
('jac-s2-2027', 1, 'https://wheelwise.weblet.tech/img/illustrative/jac-s2.jpg', 'https://www.contactcars.com/en/new-cars/jac', 'illustrative', date '2026-12-25'),
('jeep-wrangler-2023', 1, 'https://wheelwise.weblet.tech/img/illustrative/jeep-wrangler.jpg', 'https://www.contactcars.com/en/new-cars/jeep', 'illustrative', date '2026-12-25'),
('kia-carens-2026', 1, 'https://wheelwise.weblet.tech/img/illustrative/kia-carens.jpg', 'https://www.contactcars.com/en/new-cars/kia', 'illustrative', date '2026-12-25'),
('lexus-lx600-2025', 1, 'https://wheelwise.weblet.tech/img/illustrative/lexus-lx600.jpg', 'https://www.contactcars.com/en/new-cars/lexus', 'illustrative', date '2026-12-25'),
('maserati-ghibli-2025', 1, 'https://wheelwise.weblet.tech/img/illustrative/maserati-ghibli.jpg', 'https://www.contactcars.com/en/new-cars/maserati', 'illustrative', date '2026-12-25'),
('mercedes-a-250e-2023', 1, 'https://wheelwise.weblet.tech/img/illustrative/mercedes-a-250e.jpg', 'https://www.contactcars.com/en/new-cars/mercedes', 'illustrative', date '2026-12-25'),
('mercedes-cla-300-2025', 1, 'https://wheelwise.weblet.tech/img/illustrative/mercedes-cla-300.jpg', 'https://www.contactcars.com/en/new-cars/mercedes', 'illustrative', date '2026-12-25'),
('mitsubishi-lancer-2022', 1, 'https://wheelwise.weblet.tech/img/illustrative/mitsubishi-lancer.jpg', 'https://www.contactcars.com/en/new-cars/mitsubishi', 'illustrative', date '2026-12-25'),
('toyota-tamaraw-2025', 1, 'https://wheelwise.weblet.tech/img/illustrative/toyota-tamaraw.jpg', 'https://www.contactcars.com/en/new-cars/toyota', 'illustrative', date '2026-12-25'),
('volkswagen-id7-2024', 1, 'https://wheelwise.weblet.tech/img/illustrative/volkswagen-id7.jpg', 'https://www.contactcars.com/en/new-cars/volkswagen', 'illustrative', date '2026-12-25'),
('zeekr-9x-2026', 1, 'https://wheelwise.weblet.tech/img/illustrative/zeekr-9x.jpg', 'https://www.contactcars.com/en/new-cars/zeekr', 'illustrative', date '2026-12-25'),
('tesla-model-y-2026', 1, 'https://wheelwise.weblet.tech/img/illustrative/tesla-model-y.jpg', 'https://www.contactcars.com/en/new-cars/tesla', 'illustrative', date '2026-12-25'),
('tesla-model-y-2027', 1, 'https://wheelwise.weblet.tech/img/illustrative/tesla-model-y.jpg', 'https://www.contactcars.com/en/new-cars/tesla', 'illustrative', date '2026-12-25'),
('tesla-cybertruck-2024', 1, 'https://wheelwise.weblet.tech/img/illustrative/tesla-cybertruck.jpg', 'https://www.contactcars.com/en/new-cars/tesla', 'illustrative', date '2026-12-25'),
('tesla-cybertruck-2025', 1, 'https://wheelwise.weblet.tech/img/illustrative/tesla-cybertruck.jpg', 'https://www.contactcars.com/en/new-cars/tesla', 'illustrative', date '2026-12-25'),
('xiaomi-su7-2025', 1, 'https://wheelwise.weblet.tech/img/illustrative/xiaomi-su7.jpg', 'https://www.contactcars.com/en/new-cars/xiaomi', 'illustrative', date '2026-12-25'),
('xiaomi-su7-2026', 1, 'https://wheelwise.weblet.tech/img/illustrative/xiaomi-su7.jpg', 'https://www.contactcars.com/en/new-cars/xiaomi', 'illustrative', date '2026-12-25'),
('xiaomi-yu7-2027', 1, 'https://wheelwise.weblet.tech/img/illustrative/xiaomi-yu7.jpg', 'https://www.contactcars.com/en/new-cars/xiaomi', 'illustrative', date '2026-12-25'),
('dodge-charger-2025', 1, 'https://wheelwise.weblet.tech/img/illustrative/dodge-charger.jpg', 'https://www.contactcars.com/en/new-cars/dodge', 'illustrative', date '2026-12-25'),
('dodge-charger-2026', 1, 'https://wheelwise.weblet.tech/img/illustrative/dodge-charger.jpg', 'https://www.contactcars.com/en/new-cars/dodge', 'illustrative', date '2026-12-25'),
('dodge-durango-2024', 1, 'https://wheelwise.weblet.tech/img/illustrative/dodge-durango.jpg', 'https://www.contactcars.com/en/new-cars/dodge', 'illustrative', date '2026-12-25'),
('gmc-terrain-2027', 1, 'https://wheelwise.weblet.tech/img/illustrative/gmc-terrain.jpg', 'https://www.contactcars.com/en/new-cars/gmc', 'illustrative', date '2026-12-25'),
('gmc-sierra-2026', 1, 'https://wheelwise.weblet.tech/img/illustrative/gmc-sierra.jpg', 'https://www.contactcars.com/en/new-cars/gmc', 'illustrative', date '2026-12-25'),
('ford-mustang-2024', 1, 'https://wheelwise.weblet.tech/img/illustrative/ford-mustang.jpg', 'https://www.contactcars.com/en/new-cars/ford', 'illustrative', date '2026-12-25'),
('isuzu-npr-2026', 1, 'https://wheelwise.weblet.tech/img/illustrative/isuzu-npr.jpg', 'https://www.contactcars.com/en/new-cars/isuzu', 'illustrative', date '2026-12-25'),
('jaguar-f-pace-2024', 1, 'https://wheelwise.weblet.tech/img/illustrative/jaguar-f-pace.jpg', 'https://www.contactcars.com/en/new-cars/jaguar', 'illustrative', date '2026-12-25'),
('lada-granta-2026', 1, 'https://wheelwise.weblet.tech/img/illustrative/lada-granta.jpg', 'https://www.contactcars.com/en/new-cars/lada', 'illustrative', date '2026-12-25'),
('kyc-v3-2027', 1, 'https://wheelwise.weblet.tech/img/illustrative/kyc-v3.jpg', 'https://www.contactcars.com/en/new-cars/kyc', 'illustrative', date '2026-12-25'),
('foton-view-c2-2026', 1, 'https://wheelwise.weblet.tech/img/illustrative/foton-view-c2.jpg', 'https://www.contactcars.com/en/new-cars/foton', 'illustrative', date '2026-12-25'),
('leapmotor-c16-2025', 1, 'https://wheelwise.weblet.tech/img/illustrative/leapmotor-c16.jpg', 'https://www.contactcars.com/en/new-cars/leapmotor', 'illustrative', date '2026-12-25'),
('aito-m9-2024', 1, 'https://wheelwise.weblet.tech/img/illustrative/aito-m9.jpg', 'https://www.contactcars.com/en/new-cars/aito', 'illustrative', date '2026-12-25')
) as v(slug, pos, url, src, name, read_on)
join public.cars c on c.slug = v.slug
where not exists (
  select 1 from public.car_images ci where ci.car_id = c.id and ci.position = v.pos
);

commit;
