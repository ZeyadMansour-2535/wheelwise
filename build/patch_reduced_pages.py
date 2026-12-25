#!/usr/bin/env python3
"""Add the reduced page shape for the market-only rows and the Kia PV5, plus the card badge.

Run once; it edits build/gen4.py, app.js and cars.html in place.
"""
import io, re

# ---------------------------------------------------------------- gen4.py
g = '/workspace/ww-new/build/gen4.py'
s = io.open(g, encoding='utf-8').read()

REDUCED = '''

# ---------------------------------------------------------------- reduced pages
# The market-only rows and the Kia PV5 carry a price but no published specifications.
# Their page says so plainly, shows the one image with the right label, and has no
# specification table, no gallery and no credit list of its own.
REDUCED_SLUGS = {"kia-pv5-2026-elite"}


def is_reduced(c, ims):
    return c["slug"] in REDUCED_SLUGS or any(im.get("source_name") == "illustrative" for im in ims)


def reduced_page(c):
    slug = c["slug"]; ims = by.get(c["id"], [])
    ims = [im for im in ims if not im.get("hidden")]
    img = ims[0] if ims else None
    illustrative = bool(img) and img.get("source_name") == "illustrative"
    name_ = name(c)
    url = "%s/car-%s.html" % (BASE, slug)
    price = money(c.get("price_egp"), True) if c.get("price_egp") else ""
    market = "market average" in (c.get("price_source_name") or "").lower()
    photo = ""
    if img:
        cap_ar = ("صورة توضيحية، ليست السيارة الفعلية." if illustrative
                  else "المصدر: <a href=\\"%s\\" rel=\\"noopener noreferrer nofollow\\" target=\\"_blank\\">%s</a>" % (
                      esc(img.get("source_url") or ""), esc(img.get("source_name") or "contactcars.com")))
        cap_en = ("Illustrative image, not the actual car." if illustrative
                  else "Source: %s" % esc(img.get("source_name") or "contactcars.com"))
        photo = ('<figure class="detail-photo"><img src="%s" alt="%s" loading="lazy">'
                 '<figcaption class="price-note"><span class="lang-ar">%s</span>'
                 '<span class="lang-en" lang="en" dir="ltr">%s</span></figcaption></figure>'
                 % (esc(img["public_url"]), esc(name_), cap_ar, cap_en))
    labels = []
    if market:
        labels.append('<p class="price-note market-note"><span class="lang-ar">السعر متوسط سوق من كونتاكت كارز، وليس سعراً رسمياً.</span>'
                      '<span class="lang-en" lang="en" dir="ltr">This price is a market average from ContactCars, not an official price.</span></p>')
    labels.append('<p class="price-note market-note"><span class="lang-ar">المواصفات الرسمية لهذا الطراز غير منشورة لدى المصدر، لذلك لا نعرض جدول مواصفات.</span>'
                  '<span class="lang-en" lang="en" dir="ltr">The source does not publish official specifications for this trim, so there is no specification table here.</span></p>')
    return """<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>%(ttl)s</title>
<meta name="description" content="%(dsc)s">
<link rel="canonical" href="%(url)s">
<link rel="stylesheet" href="styles.css?v=%(V)s">
<link rel="stylesheet" href="ui.css?v=%(V)s">
</head>
<body>
<div id="chrome-top"></div>
<main class="wrap">
<nav class="crumbs"><a href="index.html"><span class="lang-ar">الرئيسية</span><span class="lang-en" lang="en" dir="ltr">Home</span></a><span>/</span><a href="cars.html"><span class="lang-ar">السيارات</span><span class="lang-en" lang="en" dir="ltr">All cars</span></a><span>/</span><span>%(name)s</span></nav>
<div class="detail">
<div>%(photo)s</div>
<div>
<div class="eyebrow"><span class="lang-ar">%(year)s</span><span class="lang-en" lang="en" dir="ltr">%(year)s</span></div>
<h1>%(name)s</h1>
<div class="price-line"><span class="lang-ar">%(price)s</span><span class="lang-en" lang="en" dir="ltr">%(price)s</span></div>
%(labels)s
<div class="car-actions">
<button class="btn btn-ghost" type="button" id="saveBtn" aria-pressed="false"><span class="lang-ar">احفظ هذه السيارة</span><span class="lang-en" lang="en" dir="ltr">Save this car</span></button>
<button class="btn btn-ghost" type="button" id="cmpBtn" aria-pressed="false"><span class="lang-ar">أضف إلى المقارنة</span><span class="lang-en" lang="en" dir="ltr">Add to compare</span></button>
<a class="btn btn-ghost" href="%(wa)s" id="waShare" data-msg="%(wa_msg)s" target="_blank" rel="noopener"><span class="lang-ar">مشاركة على واتساب</span><span class="lang-en" lang="en" dir="ltr">Share on WhatsApp</span></a>
<a class="btn btn-primary" href="quiz.html"><span class="lang-ar">ابدأ الاختبار</span><span class="lang-en" lang="en" dir="ltr">Start the quiz</span> <span class="arrow">→</span></a>
</div>
</div>
</div>
<div class="car-actions"><a class="btn btn-ghost" href="cars.html"><span class="lang-ar">كل السيارات</span><span class="lang-en" lang="en" dir="ltr">All cars</span></a><a class="btn btn-ghost" href="about.html"><span class="lang-ar">عن الموقع</span><span class="lang-en" lang="en" dir="ltr">About the site</span></a></div>
</main>
<div id="chrome-bottom"></div>
<script src="vendor/supabase-js.js"></script>
<script src="supabase-config.js?v=%(V)s"></script>
<script src="i18n.js?v=%(V)s"></script>
<script src="app.js?v=%(V)s"></script>
<script>window.WW_CAR = %(wcar)s;</script>
<script src="car-static.js?v=%(V)s"></script>
</body>
</html>
""" % dict(ttl=esc(ttl_for(c)), dsc=esc(desc_ar(c))[:180], url=url, V=V, name=esc(name_),
           year=esc(str(c.get("model_year") or "")), price=price, labels="\\n".join(labels),
           photo=photo, wa=esc("https://wa.me/?text=" + name_.replace(" ", "%20") + "%20" + BASE),
           wa_msg=esc(name_ + " " + url),
           wcar=json.dumps({"slug": slug, "id": c["id"], "images": [im["public_url"] for im in ims[:6]]}, ensure_ascii=False))


def ttl_for(c):
    return "%s – السعر والمواصفات والصور | WheelWise" % name(c)

'''

anchor = 'if __name__ == "__main__":'
assert s.count(anchor) == 1
s = s.replace(anchor, REDUCED.lstrip('\n') + '\n' + anchor)

old_loop = '''    for c in cars:
        open(os.path.join(OUT, "car-%s.html" % c["slug"]), "w", encoding="utf-8").write(page(c))
        n += 1'''
new_loop = '''    for c in cars:
        ims = by.get(c["id"], [])
        html = reduced_page(c) if is_reduced(c, ims) else page(c)
        open(os.path.join(OUT, "car-%s.html" % c["slug"]), "w", encoding="utf-8").write(html)
        n += 1'''
assert s.count(old_loop) == 1
s = s.replace(old_loop, new_loop)
io.open(g, 'w', encoding='utf-8').write(s)

# ---------------------------------------------------------------- app.js
a = '/workspace/ww-new/app.js'
s = io.open(a, encoding='utf-8').read()
old = 'var LIST_COLS = "id,slug,make,model,model_year,trim,price_egp,price_official_egp,price_market_egp,body_type,fuel_type,transmission,seats,image_path,use_cases,tech_level,budget_band,power_hp,summary,price_listing_status";'
new = 'var LIST_COLS = "id,slug,make,model,model_year,trim,price_egp,price_official_egp,price_market_egp,body_type,fuel_type,transmission,seats,image_path,use_cases,tech_level,budget_band,power_hp,summary,price_listing_status,price_source_name";'
assert s.count(old) == 1
s = s.replace(old, new)
io.open(a, 'w', encoding='utf-8').write(s)

# ---------------------------------------------------------------- cars.html card
c_path = '/workspace/ww-new/cars.html'
s = io.open(c_path, encoding='utf-8').read()
old = '''      priceFlag(car) +'''
new = '''      priceFlag(car) +
      (/market average/i.test(car.price_source_name || "")
        ? '<div class="lc-badge"><span class="lang-ar">سعر سوق متوسط · المواصفات غير منشورة</span><span class="lang-en" lang="en" dir="ltr">Market average price · specs not published</span></div>'
        : '') +'''
assert s.count(old) == 1
s = s.replace(old, new)
io.open(c_path, 'w', encoding='utf-8').write(s)
print('patched gen4.py, app.js, cars.html')
