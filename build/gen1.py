# -*- coding: utf-8 -*-
import json, re, html, os
cars = json.load(open("cars.json"))
imgs = json.load(open("images.json"))
by = {}
for i in imgs:
    if i.get("hidden"): continue
    by.setdefault(i["car_id"], []).append(i)
for k in by: by[k].sort(key=lambda x: x["position"] or 0)

AR_MON = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"]
EN_MON = ["January","February","March","April","May","June","July","August","September","October","November","December"]

L = {
 "band": {"economy": ("الاقتصادية","Economy"), "mid": ("المتوسطة","Mid-range"), "premium": ("المرتفعة","Premium"), "luxury": ("الفاخرة","Luxury")},
 "body": {"suv": ("SUV","SUV"), "sedan": ("سيدان","sedan"), "hatchback": ("هاتشباك","hatchback"), "pickup": ("بيك أب","pickup"), "van": ("فان","van"), "coupe": ("كوبيه","coupe")},
 "fuel": {"petrol": ("بنزين","petrol"), "diesel": ("ديزل","diesel"), "electric": ("كهرباء","electric"), "hybrid": ("هجين","hybrid")},
 "gb": {"automatic": ("أوتوماتيكي","automatic"), "manual": ("يدوي","manual"), "cvt": ("CVT","CVT"), "dct": ("DCT","DCT")},
 "use": {"city": ("المدينة","city driving"), "longdrive": ("السفر والمسافات الطويلة","long drives"), "offroad": ("الطرق الوعرة","off-road")},
 "assem": {"China":"الصين","Germany":"ألمانيا","Egypt":"مصر","Japan":"اليابان","United Kingdom":"المملكة المتحدة","Hungary":"المجر","Spain":"إسبانيا","Sweden":"السويد","South Africa":"جنوب أفريقيا","France":"فرنسا","India":"الهند","Turkey":"تركيا","South Korea":"كوريا الجنوبية","USA":"الولايات المتحدة","United States":"الولايات المتحدة","Thailand":"تايلاند","Indonesia":"إندونيسيا","Slovakia":"سلوفاكيا","Czech Republic":"التشيك","Italy":"إيطاليا","Morocco":"المغرب","Brazil":"البرازيل","Mexico":"المكسيك","Portugal":"البرتغال","Austria":"النمسا","Belgium":"بلجيكا","Netherlands":"هولندا","Poland":"بولندا","Romania":"رومانيا","Serbia":"صربيا","Slovenia":"سلوفينيا","Argentina":"الأرجنتين","Malaysia":"ماليزيا","Vietnam":"فيتنام","Taiwan":"تايوان","UAE":"الإمارات","Oman":"عُمان","Saudi Arabia":"السعودية","Tunisia":"تونس","Algeria":"الجزائر"},
}
def lab(kind, v, lang=0):
    if not v: return None
    m = L[kind].get(str(v).lower()) or L[kind].get(v)
    if not m: return str(v)
    return m[lang]
def n(v):
    if v in (None, "", []): return None
    try:
        f = float(v)
        return str(int(f)) if f == int(f) else str(f)
    except Exception: return str(v)
def money(v, ar=True):
    if v in (None, ""): return None
    s = "{:,}".format(int(float(v)))
    return ("\u2066%s جنيه\u2069" % s) if ar else ("EGP " + s)
def date(iso, lang=0):
    if not iso: return ""
    p = str(iso)[:10].split("-")
    if len(p) != 3: return str(iso)
    return ("%d %s %s" % (int(p[2]), AR_MON[int(p[1])-1], p[0])) if lang == 0 else ("%d %s %s" % (int(p[2]), EN_MON[int(p[1])-1], p[0]))
def name(c): return " ".join([c["make"], c["model"], str(c["model_year"]), c.get("trim") or ""]).strip()
def esc(s): return html.escape(str(s), quote=True)
