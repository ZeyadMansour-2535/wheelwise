# -*- coding: utf-8 -*-
"""Write the list page's data as one static file.

The cars page used to ask Supabase for 931 rows and then fire twelve more queries for the
photos, so every visit waited on the database before anything appeared. The same rows are
already in build/cars.json and build/images.json when the site is built, so the page can read
them from the site itself: one cached file instead of thirteen round trips.

Run from build/:  python3 make_data.py
Output:           data/cars-list.json   (rows in the same shape app.js builds from the database)
"""
import json, os, re, collections

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, ".."))

# The columns app.js asks for on the list page, in the same names the database returns.
COLS = ["id", "slug", "make", "model", "model_year", "trim", "price_egp", "price_official_egp",
        "price_market_egp", "body_type", "fuel_type", "transmission", "seats", "image_path",
        "use_cases", "tech_level", "budget_band", "power_hp", "price_listing_status",
        "price_source_name"]

THUMBS = os.path.join(OUT, "img", "thumbs")
COMMONS = re.compile(r"^https://upload\.wikimedia\.org/wikipedia/commons/(?:thumb/)?([0-9a-f])/([0-9a-f]{2})/([^/]+)$")


def commons_thumb(url, width=480):
    """Wikimedia serves its own resized copies, so a thumbnail needs no download."""
    m = COMMONS.match(url or "")
    if not m:
        return None
    a, ab, name = m.groups()
    if name.lower().endswith((".svg", ".gif")):
        return None
    return "https://upload.wikimedia.org/wikipedia/commons/thumb/%s/%s/%s/%dpx-%s" % (a, ab, name, width, name)


def main():
    cars = json.load(open(os.path.join(HERE, "cars.json"), encoding="utf-8"))
    imgs = json.load(open(os.path.join(HERE, "images.json"), encoding="utf-8"))
    hero, count = {}, collections.Counter()
    for im in sorted(imgs, key=lambda r: (r.get("position") or 0)):
        if im.get("hidden"):
            continue
        u = im.get("public_url") or im.get("storage_path")
        if not u:
            continue
        hero.setdefault(im["car_id"], u)
        count[im["car_id"]] += 1

    rows = []
    hosts = collections.Counter()
    for c in cars:
        row = {}
        for k in COLS:
            row[k] = c.get(k)
        if c["id"] in hero:
            row["hero_url"] = hero[c["id"]]
            # A local 480px copy (build/make_thumbs.py) beats every remote original: it is the
            # same card image at a tenth of the bytes and it comes from our own host. Wikimedia
            # already serves resized copies, so those keep their thumb URL.
            local = os.path.join(THUMBS, c["slug"] + ".jpg")
            if os.path.exists(local):
                row["thumb_url"] = "img/thumbs/%s.jpg" % c["slug"]
            else:
                row["thumb_url"] = commons_thumb(hero[c["id"]]) or hero[c["id"]]
            hosts[(hero[c["id"]].split("/")[2] if "//" in hero[c["id"]] else "local")] += 1
        row["photo_count"] = count.get(c["id"], 0)
        rows.append(row)
    rows.sort(key=lambda r: (r.get("price_egp") is None, r.get("price_egp") or 0))

    os.makedirs(os.path.join(OUT, "data"), exist_ok=True)
    path = os.path.join(OUT, "data", "cars-list.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(rows, f, ensure_ascii=False, separators=(",", ":"))
    size = os.path.getsize(path)
    print("data/cars-list.json  %d rows  %.1f KB raw  (%.1f KB gzipped)"
          % (len(rows), size / 1024.0, len(__import__("gzip").compress(open(path, "rb").read(), 9)) / 1024.0))
    print("hero hosts:", dict(hosts.most_common(6)))
    print("thumbs from Commons:", sum(1 for r in rows if r.get("thumb_url") and "commons/thumb" in r["thumb_url"]))


if __name__ == "__main__":
    main()
