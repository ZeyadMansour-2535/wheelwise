# Build tooling

These scripts generate every page in this repository from two JSON snapshots. Run them
from this directory; they read and write relative paths.

    cd build
    python3 gen4.py        # regenerates all 872 car-*.html into the repo root (~35s)
    python3 make_sitemap.py

- `gen1.py` loads `cars.json` and `images.json`, builds the label dictionaries, and skips
  images marked `hidden`. Everything else imports from it.
- `gen2.py` builds the Arabic and English descriptions and the specification rows.
- `gen3.py` builds the gallery, photo credits, JSON-LD and the price-history block. It also
  holds the asset version constant `V`. Bump it, and `sed -i 's/?v=OLD/?v=NEW/g' ../*.html`,
  before regenerating, or pages end up mixing stale assets.
- `gen4.py` holds the car-page template, writes the pages, and syncs the trim count into
  index/cars/about.
- `make_sitemap.py` rebuilds sitemap.xml from the pages that exist.
- `fill_new_rows.py` is the one-off field fill for the 355 rows added on 22 December 2026.

## The snapshots

`cars.json` and `images.json` are snapshots of the `cars` and `car_images` tables, not live
data. After any database change, refetch them before regenerating. The anon key in
`supabase-config.js` can read both tables over REST; the project ref is in the same file.
`images.json` carries `hidden` and `hidden_reason` per row, and `gen1.py` skips hidden rows,
so hiding a photo is a data change, not a code change.

Never hand-edit a `car-*.html`: regenerate it.

## ContactCars photos: the one-step way back

The 4,157 ContactCars listing photos are shown at the owner's decision, while he asks
ContactCars in writing. Their site asserts all rights reserved. To take them down again the
same day, run this once and regenerate:

    update public.car_images
       set hidden = true, hidden_reason = 'contactcars_rights'
     where source_name = 'contactcars.com';

Then refetch `images.json`, run `python3 gen4.py`, `python3 make_sitemap.py`, bump the asset
version and push. The licensed Commons photos are unaffected: they are filtered separately by
generation, recorded as `hidden_reason = 'generation_mismatch'`.
