# -*- coding: utf-8 -*-
"""Download each hero photo once and keep a 480px-wide thumbnail next to the site.

The list page shows 931 cards; about 430 of them still point at the original photo, which
runs from 47KB to 600KB. A card needs about 25KB. This makes the small copy once, stores it
in img/thumbs/, and the build then serves it from our own host. Resumable: it keeps a state
file and skips what it already has, so it can run in short passes.

Run from the repo root:  python3 build/make_thumbs.py [seconds]
"""
import json, os, sys, time, urllib.request
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(os.path.join(HERE, ".."))
STATE = os.path.join(HERE, "thumbs-state.json")
THUMBS = os.path.join(OUT, "img", "thumbs")
TMP = "/tmp/ww-thumb-dl"
UA = {"User-Agent": "WheelWise/1.0 (thumbnail for the site's own list page)"}
WIDTH = 480


def load_state():
    try:
        return json.load(open(STATE))
    except Exception:
        return {"done": {}, "failed": {}}


def save_state(s):
    json.dump(s, open(STATE, "w"), ensure_ascii=False)


def main(limit_seconds=240):
    rows = json.load(open(os.path.join(OUT, "data", "cars-list.json"), encoding="utf-8"))
    os.makedirs(THUMBS, exist_ok=True)
    os.makedirs(TMP, exist_ok=True)
    state = load_state()
    todo = []
    for r in rows:
        hero = r.get("hero_url") or ""
        slug = r["slug"]
        if not hero or hero.startswith("/") or "wheelwise.weblet.tech" in hero and "/img/illustrative/" in hero:
            continue  # already small, or served from the site
        if "/img/thumbs/" in (r.get("thumb_url") or ""):
            continue
        if "commons/thumb/" in (r.get("thumb_url") or ""):
            continue  # Wikimedia already serves a resized copy
        if slug in state["done"] or slug in state["failed"]:
            continue
        todo.append((slug, hero))
    print("to fetch:", len(todo), "already done:", len(state["done"]), "failed:", len(state["failed"]))
    t0 = time.time()
    ok = fail = 0
    for slug, url in todo:
        if time.time() - t0 > limit_seconds:
            print("time limit reached")
            break
        tmp = os.path.join(TMP, slug + ".bin")
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=20) as r:
                data = r.read(8 * 1024 * 1024)
            open(tmp, "wb").write(data)
            im = Image.open(tmp).convert("RGB")
            w, h = im.size
            if w > WIDTH:
                im = im.resize((WIDTH, max(1, round(h * WIDTH / w))), Image.LANCZOS)
            im.save(os.path.join(THUMBS, slug + ".jpg"), "JPEG", quality=78, optimize=True, progressive=True)
            state["done"][slug] = os.path.getsize(os.path.join(THUMBS, slug + ".jpg"))
            ok += 1
        except Exception as e:
            state["failed"][slug] = str(e)[:80]
            fail += 1
        finally:
            try:
                os.remove(tmp)
            except Exception:
                pass
        if (ok + fail) % 25 == 0:
            save_state(state)
            print("  ..", ok + fail, "in", round(time.time() - t0), "s")
    save_state(state)
    total = sum(state["done"].values())
    print("fetched now:", ok, "failed:", fail, "thumbs on disk:", len(state["done"]),
          "total KB:", round(total / 1024), "elapsed:", round(time.time() - t0), "s")


if __name__ == "__main__":
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 240)
