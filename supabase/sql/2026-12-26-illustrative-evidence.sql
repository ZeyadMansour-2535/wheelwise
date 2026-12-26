-- Fifth evidence type for the photo intake rule (owner decision, 26 Dec 2026):
-- the 48 cars with no photo get a generated illustration, not a photograph.
-- An illustration may only be visible when it is flagged as one, so the page labels it and no
-- source credit is implied.

alter table public.car_images
  drop constraint if exists car_images_illustrative_is_flagged;
alter table public.car_images
  add constraint car_images_illustrative_is_flagged
  check (match_evidence is distinct from 'illustrative_generated' or source_name = 'illustrative');
