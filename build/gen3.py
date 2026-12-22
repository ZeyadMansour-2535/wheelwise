# -*- coding: utf-8 -*-
from gen2 import *
import json, os

V = "20261221-93"
BASE = "https://zeyadmansour-2535.github.io/wheelwise"
HEAD_SCRIPT = '''<script>
try { var l = localStorage.getItem("ww-lang"); if (l !== "ar" && l !== "en") { l = ((navigator.language||"").toLowerCase().indexOf("ar") === 0) ? "ar" : null; if (!l) { try { l = (Intl.DateTimeFormat().resolvedOptions().timeZone === "Africa/Cairo") ? "ar" : "en"; } catch(e) { l = "en"; } } }
document.documentElement.setAttribute("lang", l); document.documentElement.setAttribute("dir", l === "ar" ? "rtl" : "ltr"); } catch (e) { }
try { var st = localStorage.getItem("ww-theme"), sys = (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches) ? "light" : "dark"; document.documentElement.setAttribute("data-theme", (st === "light" || st === "dark") ? st : sys); } catch (e) { }
</script>'''

def gallery(c, ims, slot=""):
    if not ims:
        return slot
    main = ims[0]
    thumbs = ""
    if len(ims) > 1:
        thumbs = '<div class="gallery-thumbs">' + "".join(
            '<button type="button" data-i="%d" class="%s" aria-label="%d"><img src="%s" alt="" loading="lazy"></button>'
            % (i, "on" if i == 0 else "", i + 1, esc(im["public_url"])) for i, im in enumerate(ims)) + "</div>"
    return ('<div class="gallery"><div class="gallery-main"><img id="galleryImg" src="%s" alt="%s" width="%s" height="%s">%s</div>%s</div>'
            % (esc(main["public_url"]), esc(name(c)), main.get("width") or 1049, main.get("height") or 590,
               '<span class="gallery-count" dir="ltr">1 / %d</span>' % len(ims) if len(ims) > 1 else "", thumbs))

def photo_credit(im):
    if not im: return ""
    who = im.get("credit_author") or im.get("credit_text")
    bits = []
    if who: bits.append(esc(who))
    if im.get("credit_license"):
        lic = esc(im["credit_license"])
        if im.get("credit_license_url"):
            lic = '<a href="%s" rel="noopener noreferrer nofollow" target="_blank">%s</a>' % (esc(im["credit_license_url"]), lic)
        bits.append(lic)
    src = esc(im.get("source_name") or "contactcars.com")
    if im.get("source_url"):
        src = '<a href="%s" rel="noopener noreferrer nofollow" target="_blank">%s</a>' % (esc(im["source_url"]), src)
    bits.append("المصدر: " + src)
    if im.get("read_on"): bits.append("قراءة " + date(im["read_on"]))
    return " · ".join(bits)

def history_block(c, lang=0):
    pts = []
    for x in (c.get("price_history") or []):
        if x.get("price") and x.get("checked_on"):
            pts.append((str(x["checked_on"])[:10], int(float(x["price"]))))
    if c.get("price_egp") and c.get("price_checked_on"):
        pts.append((str(c["price_checked_on"])[:10], int(float(c["price_egp"]))))
    seen = set(); uniq = []
    for d, p in sorted(pts):
        if (d, p) in seen: continue
        seen.add((d, p)); uniq.append((d, p))
    if not uniq:
        return "<p>%s</p>" % ("لم يُسجَّل سعر لهذا الطراز بعد." if lang == 0 else "No price has been recorded for this trim yet.")
    if len(uniq) == 1:
        d, p = uniq[0]
        return "<p>%s %s — %s. %s</p>" % (
            "أول تسجيل للسعر:" if lang == 0 else "Price first recorded on:",
            date(d, lang), money(p, lang == 0),
            "لا يوجد سجل كافٍ لرسم اتجاه بعد." if lang == 0 else "There is not enough history to draw a trend yet.")
    top = max(p for _, p in uniq); bot = min(p for _, p in uniq)
    rows = []
    for d, p in uniq:
        pct = 8 + (92.0 * (p - bot) / (top - bot)) if top > bot else 50
        rows.append('<li><span class="t-date">%s</span><span class="t-bar"><i style="width:%.1f%%"></i></span><span class="t-val">%s</span></li>'
                    % (date(d, lang), pct, money(p, lang == 0)))
    delta = uniq[-1][1] - uniq[0][1]
    pct = (100.0 * delta / uniq[0][1]) if uniq[0][1] else 0
    note = ("التغيّر من %s إلى %s: %+.1f%%" % (date(uniq[0][0], lang), date(uniq[-1][0], lang), pct)) if lang == 0 \
        else ("Change from %s to %s: %+.1f%%" % (date(uniq[0][0], lang), date(uniq[-1][0], lang), pct))
    method = "قراءات الموقع نفسه، وتُضاف نقطة كلما تغيّر السعر المُعلن." if lang == 0 else "Readings taken by WheelWise itself; a point is added whenever the listed price changes."
    return '<ul class="trend">' + "".join(rows) + '</ul><p class="spec-note">%s</p><p class="spec-note">%s</p>' % (esc(note), esc(method))

def spec_block(c, lang=0):
    rows = spec_rows(c, lang)
    if not rows: return ""
    return '<div class="spec-block">' + "".join(
        '<div class="spec-row"><span>%s</span><span>%s</span></div>' % (esc(a), esc(b)) for a, b in rows) + "</div>"

def src_year(c):
    """The model year the price was actually read from, when the updater stamped one."""
    v = c.get("price_source_model_year") or c.get("price_source_year")
    try:
        return int(v) if v not in (None, "") else None
    except Exception:
        return None


def jsonld(c, ims, url):
    d = {"@context": "https://schema.org", "@type": "Vehicle", "name": name(c), "url": url,
         "brand": {"@type": "Brand", "name": c["make"]}, "model": c["model"], "vehicleModelDate": str(c["model_year"]),
         "description": desc_en(c), "sku": c["slug"]}
    if c.get("body_type"): d["bodyType"] = lab("body", c["body_type"], 1)
    if c.get("seats"): d["vehicleSeatingCapacity"] = int(c["seats"])
    if c.get("fuel_type"): d["fuelType"] = lab("fuel", c["fuel_type"], 1)
    if c.get("transmission"): d["vehicleTransmission"] = lab("gb", c["transmission"], 1)
    if c.get("engine_cc") or c.get("power_hp"):
        e = {"@type": "EngineSpecification"}
        if c.get("engine_cc"): e["engineDisplacement"] = {"@type": "QuantitativeValue", "value": float(c["engine_cc"]), "unitCode": "CMQ"}
        if c.get("power_hp"): e["enginePower"] = {"@type": "QuantitativeValue", "value": float(c["power_hp"]), "unitCode": "BHP"}
        if c.get("torque_nm"): e["torque"] = {"@type": "QuantitativeValue", "value": float(c["torque_nm"]), "unitCode": "NU"}
        d["vehicleEngine"] = e
    if ims: d["image"] = [im["public_url"] for im in ims[:6]]
    if c.get("price_egp"):
        st = (c.get("price_listing_status") or "listed").strip()
        off = {"@type": "Offer", "price": int(float(c["price_egp"])), "priceCurrency": "EGP", "url": url,
               "priceValidUntil": str(c.get("price_checked_on") or "")[:10],
               "seller": {"@type": "Organization", "name": "WheelWise"}}
        # Never claim availability we cannot stand behind.
        if st == "listed":
            off["availability"] = "https://schema.org/InStock"
        elif st == "not_listed":
            off["availability"] = "https://schema.org/OutOfStock"
        sy = src_year(c)
        if sy and str(sy) != str(c.get("model_year")):
            off["name"] = "Price read from a %s model-year listing" % sy
            off["description"] = ("This %s trim is not listed by the source for its own model year; "
                                  "the price is for model year %s, read %s."
                                  % (c.get("model_year"), sy, str(c.get("price_checked_on") or "")[:10]))
            d.setdefault("additionalProperty", []).append(
                {"@type": "PropertyValue", "name": "priceSourceModelYear", "value": str(sy)})
        d["offers"] = off
    return json.dumps(d, ensure_ascii=False, indent=1)
