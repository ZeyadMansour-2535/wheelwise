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

## Photo intake rule (owner decision, 26 December 2026)

No photo is visible on the site unless its **model and generation were confirmed**. A photo
without evidence stays hidden and the car shows the silhouette panel. This is enforced in the
database, not by habit: `car_images` carries `match_evidence`, `match_confirmed_on` and
`match_confirmed_by`, and the constraint `car_images_match_evidence_required`
(`check (hidden or match_evidence is not null)`) makes any insert or update that would publish
an unevidenced photo fail.

Every photo already in the table was grandfathered as `legacy_pre_rule` on 26 December 2026, the
night of the wrong-photo sweep. Anything added after that date must carry real evidence.

**How a photo gets confirmed** (one of these, recorded in `match_evidence`):

| evidence | what the pipeline needs |
| --- | --- |
| `own_listing` | the photo was read off this exact trim's own listing page; `source_url` on the dealer or brand site |
| `commons_file` | a Wikimedia Commons file page; the filename names the model, and any year in it is within two years of the trim |
| `press_site` | a manufacturer or official importer press page for this model and generation |
| `visual_review` | a person compared the photo with the model and generation, with `confirmed_by` and `evidence_note` saying what was compared |
| `illustrative_generated` | a generated illustration, not a photograph; `source_name` must be `illustrative`, with `confirmed_by` (who generated it), `match_confirmed_on` (when), a licence line saying it is an illustration, and an `evidence_note` naming the model and the design references |

An illustration is not a photo of the car, so it carries its own evidence type and is held to one
more rule: the constraint `car_images_illustrative_is_flagged`
(`check (match_evidence is distinct from 'illustrative_generated' or source_name = 'illustrative')`)
means an illustration can only be published when the page is able to label it as one. The page
branches on `source_name = 'illustrative'` for the label and shows no source credit.

The only sanctioned way to add photos is `build/accept_photos.py`. It checks the evidence above,
writes accepted rows visible with the evidence stamped, and writes anything that fails as
`hidden = true, hidden_reason = 'unconfirmed'` so it cannot show a wrong photo and can be fixed
later. Nothing is deleted, nothing is auto-published.

    python3 accept_photos.py candidates.json > insert.sql   # review the SQL, then run it
