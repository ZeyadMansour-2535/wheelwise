-- Photo intake rule (owner decision, 26 Dec 2026):
--   No photo is visible unless its model AND generation were confirmed.
--   A photo without evidence stays hidden, and the car shows the silhouette.
-- This makes the rule real: the database refuses a visible row that carries no evidence.

alter table public.car_images
  add column if not exists match_evidence text,        -- how model + generation were confirmed
  add column if not exists match_confirmed_on date,    -- when
  add column if not exists match_confirmed_by text;    -- who or what confirmed it

-- Grandfather everything already in the table: the 26 Dec sweep reviewed those photos by eye.
update public.car_images
   set match_evidence = 'legacy_pre_rule',
       match_confirmed_on = date '2026-12-26',
       match_confirmed_by = 'wrong-photo sweep, 26 Dec 2026'
 where match_evidence is null;

-- The rule itself. Any insert or update that tries to make a photo visible without evidence fails.
alter table public.car_images
  drop constraint if exists car_images_match_evidence_required;
alter table public.car_images
  add constraint car_images_match_evidence_required
  check (hidden or match_evidence is not null);

-- What counts as evidence, for the record:
--   own_listing    the photo was read off this exact trim's own listing page
--   commons_file   Wikimedia Commons file page, filename names the model, year within 2 of the trim
--   press_site     a manufacturer or official importer press page for this model and generation
--   visual_review  a person compared the photo with the model and generation and recorded who and when
-- Rows added without evidence must be written with hidden = true and hidden_reason = 'unconfirmed'.
