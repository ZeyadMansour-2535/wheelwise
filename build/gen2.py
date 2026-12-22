# -*- coding: utf-8 -*-
from gen1 import *

def missing_fields(c):
    out = []
    if not c.get("engine_cc"): out.append(("سعة المحرك", "engine size"))
    if not c.get("power_hp"): out.append(("القوة", "power"))
    if not c.get("torque_nm"): out.append(("العزم", "torque"))
    if not c.get("length_mm"): out.append(("الأبعاد", "dimensions"))
    if not c.get("fuel_economy"): out.append(("استهلاك الوقود", "fuel economy"))
    if not c.get("safety_level"): out.append(("مستوى الأمان", "safety rating"))
    if not c.get("equipment"): out.append(("قائمة التجهيزات", "equipment list"))
    return out

def desc_ar(c):
    s = []
    band = lab("band", c.get("budget_band"), 0); body = lab("body", c.get("body_type"), 0)
    first = "تأتي %s" % name(c)
    if band: first += " في الفئة السعرية %s" % band
    if body: first += " بهيكل %s" % body
    s.append(first + ".")
    if c.get("seats"): s.append("وتتسع لـ%s أشخاص." % n(c["seats"]))
    eng = []
    if c.get("engine_cc"): eng.append("محرك سعة %s سي سي" % n(c["engine_cc"]))
    if c.get("power_hp"): eng.append("قوة %s حصاناً" % n(c["power_hp"]))
    if c.get("torque_nm"): eng.append("عزماً %s نيوتن.متر" % n(c["torque_nm"]))
    tail = []
    if lab("gb", c.get("transmission"), 0): tail.append("ناقل حركة %s" % lab("gb", c.get("transmission"), 0))
    if lab("fuel", c.get("fuel_type"), 0): tail.append("وقود %s" % lab("fuel", c.get("fuel_type"), 0))
    if eng: s.append("وتنتج " + "، و".join(eng) + ("، مع " + " و".join(tail) if tail else "") + ".")
    elif tail: s.append("وتعمل بـ" + " و".join(tail) + ".")
    if c.get("assembly") and L["assem"].get(c["assembly"]):
        s.append("ويُجمَّع هذا الطراز في %s." % L["assem"][c["assembly"]])
    uses = [lab("use", u, 0) for u in (c.get("use_cases") or [])]
    uses = [u for u in uses if u]
    if uses: s.append("والأنسب له %s." % " و".join(uses))
    if c.get("price_egp"):
        s.append("السعر المُعلن %s، قرأه الموقع من %s في %s، وهو سعر إرشادي وليس عرضاً للبيع."
                 % (money(c["price_egp"]), c.get("price_source_name") or "المصدر", date(c.get("price_checked_on"))))
    mf = missing_fields(c)
    if mf: s.append("لم ينشر المصدر بيانات عن %s، ولذلك لا نذكرها." % "، ".join(m[0] for m in mf))
    return " ".join(s)

def desc_en(c):
    s = []
    band = lab("band", c.get("budget_band"), 1); body = lab("body", c.get("body_type"), 1)
    first = "The %s" % name(c)
    if band: first += " sits in the %s price band" % band.lower()
    if body: first += " as a %s" % body
    s.append(first + ".")
    if c.get("seats"): s.append("It seats %s." % n(c["seats"]))
    eng = []
    if c.get("engine_cc"): eng.append("a %s cc engine" % n(c["engine_cc"]))
    if c.get("power_hp"): eng.append("%s hp" % n(c["power_hp"]))
    if c.get("torque_nm"): eng.append("%s Nm of torque" % n(c["torque_nm"]))
    tail = []
    if lab("gb", c.get("transmission"), 1): tail.append(("an " if lab("gb", c.get("transmission"), 1)[0].lower() in "aeiou" else "a ") + "%s gearbox" % lab("gb", c.get("transmission"), 1))
    if lab("fuel", c.get("fuel_type"), 1): tail.append("%s fuel" % lab("fuel", c.get("fuel_type"), 1))
    if eng: s.append("It makes " + ", ".join(eng) + (" through " + " and ".join(tail) if tail else "") + ".")
    elif tail: s.append("It runs on " + " and ".join(tail) + ".")
    if c.get("assembly") and L["assem"].get(c["assembly"]):
        s.append("This trim is assembled in %s." % c["assembly"])
    uses = [lab("use", u, 1) for u in (c.get("use_cases") or [])]
    uses = [u for u in uses if u]
    if uses: s.append("It suits %s." % " and ".join(uses))
    if c.get("price_egp"):
        s.append("The listed price is %s, read from %s on %s. It is indicative, not an offer for sale."
                 % (money(c["price_egp"], ar=False), c.get("price_source_name") or "the source", date(c.get("price_checked_on"), 1)))
    mf = missing_fields(c)
    if mf: s.append("The source does not publish %s, so we leave them out." % ", ".join(m[1] for m in mf))
    return " ".join(s)

def spec_rows(c, lang=0):
    rows = []
    def add(a, b, unit=""):
        if b in (None, "", []): return
        rows.append((a, "%s%s" % (b, (" " + unit) if unit else "")))
    if lang == 0:
        add("الهيكل", lab("body", c.get("body_type"), 0)); add("المقاعد", n(c.get("seats")))
        add("سعة المحرك", n(c.get("engine_cc")), "سي سي"); add("القوة", n(c.get("power_hp")), "حصان")
        add("العزم", n(c.get("torque_nm")), "نيوتن.متر"); add("ناقل الحركة", lab("gb", c.get("transmission"), 0))
        add("الوقود", lab("fuel", c.get("fuel_type"), 0)); add("بلد التجميع", L["assem"].get(c.get("assembly")))
        add("الفئة السعرية", lab("band", c.get("budget_band"), 0)); add("الموديل", str(c.get("model_year")))
        add("الفئة", c.get("trim"))
    else:
        add("Body", lab("body", c.get("body_type"), 1)); add("Seats", n(c.get("seats")))
        add("Engine", n(c.get("engine_cc")), "cc"); add("Power", n(c.get("power_hp")), "hp")
        add("Torque", n(c.get("torque_nm")), "Nm"); add("Gearbox", lab("gb", c.get("transmission"), 1))
        add("Fuel", lab("fuel", c.get("fuel_type"), 1)); add("Assembly", c.get("assembly"))
        add("Price band", lab("band", c.get("budget_band"), 1)); add("Model year", str(c.get("model_year")))
        add("Trim", c.get("trim"))
    return rows
