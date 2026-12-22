# -*- coding: utf-8 -*-
"""Fill the six fields on newly added rows, using the same scales as the existing catalogue."""
import json, re, sys
sys.path.insert(0, '/workspace/build')
import gen2

LUX = {"bmw","mercedes-benz","mercedes","audi","porsche","genesis","lexus","volvo","land rover",
       "jaguar","maserati","cadillac","bentley","ferrari","lamborghini","alfa romeo","mini","infiniti","tesla"}
SPORT = {"porsche","bmw","mini","alfa romeo","maserati"}

def band(price):
    try: p = float(price)
    except Exception: return None
    if p <= 1_200_000: return "economy"
    if p <= 2_400_000: return "mid"
    if p <= 3_000_000: return "premium"
    return "luxury"

def style(c):
    mk = (c.get("make") or "").strip().lower()
    if mk in SPORT and band(c.get("price_egp")) in ("premium", "luxury"): return "sporty"
    if mk in LUX: return "luxury"
    return "practical"

def tech(c):
    b = band(c.get("price_egp"))
    base = {"economy": 2, "mid": 3, "premium": 4, "luxury": 5}.get(b, 3)
    eq = (c.get("equipment") or "").lower()
    if any(k in eq for k in ("360", "adaptive", "head-up", "hud", "lane", "adas")): base = min(5, base + 1)
    return base

def uses(c):
    body = (c.get("body_type") or "").lower(); fuel = (c.get("fuel_type") or "").lower()
    seats = c.get("seats") or 0
    out = ["city"]
    if body in ("suv", "pickup"): out.append("offroad")
    if body in ("van",) or seats >= 7: out.append("longdrive")
    if band(c.get("price_egp")) in ("premium", "luxury") and "longdrive" not in out: out.append("longdrive")
    if fuel in ("electric",) and len(out) == 1: out.append("city")
    return sorted(set(out), key=["city", "longdrive", "offroad"].index)

def summary(c):
    d = gen2.desc_ar(c) or ""
    parts = [p.strip() for p in re.split(r"(?<=\.)\s+", d) if p.strip()]
    keep = []
    for p in parts[:3]:
        if "لم ينشر المصدر" in p: break
        keep.append(p)
    return " ".join(keep) if keep else ""

def fill(c):
    row = {}
    if not c.get("budget_band"): row["budget_band"] = band(c.get("price_egp"))
    if not c.get("brand_style"): row["brand_style"] = style(c)
    if not c.get("tech_level"): row["tech_level"] = tech(c)
    if not c.get("use_cases"): row["use_cases"] = uses(c)
    if not c.get("summary"): row["summary"] = summary(c)
    return {k: v for k, v in row.items() if v not in (None, "", [])}

if __name__ == "__main__":
    cars = json.load(open('/workspace/build/cars.json'))
    new = [x for x in cars if (x.get("created_at") or "")[:10] == "2026-12-22"]
    filled = 0; dist = {}
    for c in new:
        f = fill(c)
        if f: filled += 1
        for k, v in f.items(): dist.setdefault(k, {}).setdefault(str(v), 0); dist[k][str(v)] += 1
    print("new rows", len(new), "fillable", filled)
    for k, v in dist.items(): print(k, sorted(v.items(), key=lambda kv: -kv[1])[:6])
    for c in new[:3]:
        f = fill(c)
        print("---", c["slug"], {k: (str(v)[:90]) for k, v in f.items()})
