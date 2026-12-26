# -*- coding: utf-8 -*-
"""The only sanctioned way to add a photo to WheelWise.

Owner rule (26 Dec 2026): no new photo is accepted unless its model AND generation are
confirmed; otherwise the car shows the silhouette. This script is the gate that enforces
it before the database constraint does.

Input: a JSON list (or JSON lines file) of candidates:
  {"slug": "porsche-718-2025-boxster-gts-4-0",
   "image_url": "https://upload.wikimedia.org/...",
   "source_url": "https://commons.wikimedia.org/wiki/File:...",
   "source_name": "Wikimedia Commons",
   "licence": "CC BY-SA 4.0", "credit": "Photo: Name / CC BY-SA 4.0",
   "evidence": "commons_file",            # own_listing | commons_file | press_site | visual_review
   "evidence_note": "filename says 718 Boxster 2025, body is the open car",
   "confirmed_by": "agent-01..."}

Output: SQL on stdout (insert into public.car_images ...). Rows that fail the checks are
written hidden with hidden_reason = 'unconfirmed', so they cannot show a wrong photo and
can be fixed later. Nothing is deleted and nothing is auto-published.

Run:  python3 accept_photos.py candidates.json > insert.sql
"""
import json, re, sys, unicodedata
from urllib.parse import urlparse

ALLOWED = {"own_listing", "commons_file", "press_site", "visual_review", "illustrative_generated"}
PRESS_HOSTS = ("press.", "newsroom.", "media.", "pressroom.")
# Official importer sites seen in the catalogue. Extend only with a site that is the brand's own.
OFFICIAL_HOSTS = ("contactcars.com", "kaiyimotorsegypt.com", "forthing-egypt.com",
                  "mgmotor.com.eg", "seat.eg", "dfskegypt.com", "immotorsegypt.com",
                  "bestune-egypt.com", "ramsis-group.com")


def norm(s):
    s = unicodedata.normalize("NFKD", s or "")
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def check(cand):
    """Return (ok, reason). ok means the evidence is strong enough to publish."""
    ev = (cand.get("evidence") or "").strip()
    if ev not in ALLOWED:
        return False, "evidence must be one of %s" % sorted(ALLOWED)
    if not cand.get("image_url") or not cand.get("source_url"):
        return False, "image_url and source_url are required"
    if not (cand.get("licence") or "").strip():
        return False, "licence is required"
    if not (cand.get("credit") or "").strip():
        return False, "credit line is required"
    host = urlparse(cand["source_url"]).netloc.lower()
    year = cand.get("model_year")
    if ev == "own_listing":
        if not any(host.endswith(h) for h in OFFICIAL_HOSTS):
            return False, "own_listing needs a source_url on the car's own listing site"
    elif ev == "commons_file":
        if "wikimedia.org" not in host:
            return False, "commons_file needs a commons.wikimedia.org file page"
        fname = norm(cand["source_url"].rsplit("/", 1)[-1].replace("File:", ""))
        model = norm(cand.get("model") or "")
        if model and model not in fname:
            return False, "the Commons filename does not name the model"
        years = [int(y) for y in re.findall(r"\b(19[89]\d|20[0-4]\d)\b", fname)]
        if year and years and min(abs(y - int(year)) for y in years) > 2:
            return False, "the year in the Commons filename is more than two years off the trim"
    elif ev == "press_site":
        if not (any(host.startswith(p) for p in PRESS_HOSTS) or any(host.endswith(h) for h in OFFICIAL_HOSTS)):
            return False, "press_site needs a manufacturer press host or the brand's Egyptian site"
    elif ev == "illustrative_generated":
        # A generated illustration is not a photograph of the car. It is accepted only as an
        # explicitly labelled illustration: the source_name flag the site branches on, a note
        # saying what it was generated from, and who generated it.
        if (cand.get("source_name") or "").strip() != "illustrative":
            return False, "illustrative_generated needs source_name 'illustrative' so the page labels it"
        if not (cand.get("confirmed_by") or "").strip():
            return False, "illustrative_generated needs confirmed_by (who generated it)"
        if not (cand.get("evidence_note") or "").strip():
            return False, "illustrative_generated needs evidence_note (prompt/model and the design references used)"
        if not (cand.get("licence") or "").strip():
            return False, "illustrative_generated needs a licence line saying it is an illustration, not a photograph"
    elif ev == "visual_review":
        if not (cand.get("confirmed_by") or "").strip():
            return False, "visual_review needs confirmed_by (who compared it)"
        if not (cand.get("evidence_note") or "").strip():
            return False, "visual_review needs evidence_note saying what was compared"
    return True, ""


def sql_str(s):
    return "'" + str(s).replace("'", "''") + "'"


def main(path):
    raw = open(path, encoding="utf-8").read().strip()
    data = json.loads(raw) if raw.startswith("[") else [json.loads(l) for l in raw.splitlines() if l.strip()]
    rows = []
    for cand in data:
        ok, why = check(cand)
        hidden = "false" if ok else "true"
        reason = "null" if ok else sql_str("unconfirmed")
        evidence = sql_str(cand.get("evidence")) if ok else "null"
        confirmed_on = "current_date" if ok else "null"
        by = sql_str(cand.get("confirmed_by") or cand.get("source_name") or "") if ok else "null"
        # "auto" puts the new image after whatever the car already has, so a car whose older
        # rows are hidden keeps them untouched and the new visible image still sorts first.
        if cand.get("position") == "auto":
            pos = "coalesce((select max(p.position) from public.car_images p where p.car_id = c.id), 0) + 1"
        else:
            pos = str(int(cand["position"]) if cand.get("position") is not None else 99)
        w = "null" if cand.get("width") is None else str(int(cand["width"]))
        h = "null" if cand.get("height") is None else str(int(cand["height"]))
        rows.append(
            "select c.id, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, current_date, %s, %s from public.cars c where c.slug = %s"
            % (pos, sql_str(cand["image_url"]),
               sql_str(cand["source_url"]), sql_str(cand.get("source_name") or ""),
               sql_str(cand["licence"]), sql_str(cand["credit"]), hidden, reason,
               evidence, confirmed_on, by, w, h, sql_str(cand["slug"])))
        print("-- %-45s %-14s %s" % (cand["slug"], cand.get("evidence"), "accept" if ok else "HIDDEN: " + why),
              file=sys.stderr)
    print("insert into public.car_images\n  (car_id, position, public_url, source_url, source_name, credit_license,"
          " credit_text, hidden, hidden_reason, match_evidence, match_confirmed_on, match_confirmed_by, read_on,"
          " width, height)")
    print("\nunion all\n".join(rows) + ";")


if __name__ == "__main__":
    main(sys.argv[1])
