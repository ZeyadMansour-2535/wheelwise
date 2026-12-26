# -*- coding: utf-8 -*-
from gen3 import *
import sys
OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

SIL_PATHS = {
    "sedan": "M3 27v-4c0-3 2-4 6-5l18-3 11-6c2-1 5-2 9-2h9c4 0 7 1 10 3l9 6 13 3c3 1 5 2 5 5v3z",
    "suv": "M3 27v-5c0-3 2-4 6-5l14-2 9-8c2-2 4-2 7-2h16c3 0 5 1 7 3l8 7 15 2c3 1 5 2 5 5v5z",
    "hatchback": "M3 27v-4c0-3 2-4 6-5l16-3 10-6c2-1 5-2 8-2h8c4 0 7 1 10 3l10 7 12 3c3 1 5 2 5 5v2z",
    "pickup": "M3 27v-5c0-3 2-4 6-4h20l8-7c2-2 4-2 7-2h14c3 0 5 1 7 3l7 6h6v9z",
    "van": "M3 27v-7c0-3 2-5 6-5h14l8-8c2-2 4-2 7-2h20c3 0 5 1 7 3l10 10 14 2c3 1 5 2 5 5v2z",
    "coupe": "M3 27v-4c0-3 2-4 6-5l20-3 12-6c2-1 5-2 8-2h6c4 0 7 1 10 3l12 7 14 3c3 1 5 2 5 5v2z",
}


def sil(car):
    d = SIL_PATHS.get(car.get("body_type") or "", SIL_PATHS["sedan"])
    return ('<svg viewBox="0 0 100 38" aria-hidden="true" focusable="false"><path d="%s"/>'
            '<circle cx="22" cy="29" r="6"/><circle cx="78" cy="29" r="6"/></svg>' % d)


def listing_route(c):
    """The page a buyer would open to see the car on the source site."""
    url = c.get("contactcars_trim_url") or c.get("price_source_url") or ""
    if not url:
        return None, None, False
    name = "contactcars.com" if c.get("contactcars_trim_url") else (c.get("price_source_name") or "المصدر")
    # A brand page is not the car's own listing, so it gets its own honest label.
    exact = bool(c.get("contactcars_trim_url")) or (c.get("price_source_name") or "").lower() == "sayarat"
    return url, name, exact

def photos_split(ims):
    listing = [i for i in ims if "commons" not in (i.get("source_name") or "").lower() and "wiki" not in (i.get("source_name") or "").lower()]
    commons = [i for i in ims if i not in listing]
    return listing, commons


NOTE_AR = [
    (r"source lists this model as (\d{4}(?:/\d{4})?) only", r"المصدر يعرض هذا الطراز بموديل \1 فقط"),
    (r"no longer in the source catalogue", "لم يعد موجوداً في كتالوج المصدر"),
    (r"the source lists this model with a different body, seat count or drivetrain", "المصدر يعرض هذا الطراز بهيكل أو عدد مقاعد أو منظومة دفع مختلفة"),
    (r"the closest source row was claimed by another car", "أقرب صف في المصدر مسجَّل لسيارة أخرى"),
    (r"the source lists this model but not at a comparable price", "المصدر يعرض هذا الطراز لكن بسعر غير قابل للمقارنة"),
    (r"price moved ([0-9.]+)% since the last check - waiting for review", r"تغيّر السعر بنسبة \1% منذ آخر تحقق، وهو قيد المراجعة"),
]
def note_ar(note):
    if not note: return ""
    for pat, rep in NOTE_AR:
        m = re.fullmatch(pat, note.strip())
        if m:
            return re.sub(pat, rep, note.strip())
    return note

def status_block(c):
    st = (c.get("price_listing_status") or "listed").strip()
    if st == "listed":
        return ""
    note = c.get("price_listing_note") or ""
    checked = date(c.get("price_listing_checked_on"))
    checked_en = date(c.get("price_listing_checked_on"), 1)
    if st == "not_listed":
        ar = ("<p class=\"status-note status-gone\"><strong>لم يعد معروضاً على المصدر.</strong> "
              "لم يعد هذا الطراز مدرجاً لدى المصدر اعتباراً من %s، والسعر المعروض هو آخر سعر معروف له وليس سعراً حالياً." % checked)
        en = ("<p class=\"status-note status-gone\"><strong>No longer listed at the source.</strong> "
              "This trim was no longer listed by the source as of %s; the price shown is the last known one, not a current price." % checked_en)
    else:
        ar = ("<p class=\"status-note status-check\"><strong>لم نتمكن من التحقق من السعر.</strong> "
              "تعذّر التحقق من سعر هذا الطراز لدى المصدر في %s، والسعر المعروض آخر سعر معروف له." % checked)
        en = ("<p class=\"status-note status-check\"><strong>Price could not be re-verified.</strong> "
              "The price of this trim could not be re-verified at the source on %s; the price shown is the last known one." % checked_en)
    if note:
        ar += " <span class=\"status-why\">السبب: %s.</span>" % esc(note_ar(note))
        en += " <span class=\"status-why\">Reason: %s.</span>" % esc(note)
    ar += "</p>"; en += "</p>"
    return ('<div class="lang-ar">%s</div><div class="lang-en" lang="en" dir="ltr">%s</div>' % (ar, en))

def year_note(c, lang=0):
    """Say plainly when the price comes from a different model year than the trim."""
    sy = src_year(c)
    if not sy or str(sy) == str(c.get("model_year")):
        return ""
    if lang == 0:
        return ('<p class="price-year"><strong>السعر من إعلان موديل %s.</strong> '
                'هذا الطراز موديل %s، والمصدر لا يعرضه لهذا العام؛ قراءة السعر %s.</p>'
                % (sy, c.get("model_year"), date(c.get("price_checked_on"))))
    return ('<p class="price-year" lang="en" dir="ltr"><strong>The price is from a %s model-year listing.</strong> '
            'This trim is a %s model and the source does not list it for that year; price read %s.</p>'
            % (sy, c.get("model_year"), date(c.get("price_checked_on"), 1)))


def price_caption(c, lang=0):
    st = (c.get("price_listing_status") or "listed").strip()
    if st == "not_listed":
        return ("آخر سعر معروف · قراءة %s · المصدر: %s · ليس سعراً حالياً" % (date(c.get("price_checked_on")), esc(c.get("price_source_name") or ""))) if lang == 0 \
            else ("Last known price · read %s · source: %s · not a current price" % (date(c.get("price_checked_on"), 1), esc(c.get("price_source_name") or "")))
    if st == "unverified":
        return ("سعر غير متحقق منه · قراءة %s · المصدر: %s · السعر إرشادي وليس عرضاً" % (date(c.get("price_checked_on")), esc(c.get("price_source_name") or ""))) if lang == 0 \
            else ("Unverified price · read %s · source: %s · indicative, not an offer" % (date(c.get("price_checked_on"), 1), esc(c.get("price_source_name") or "")))
    return ("قراءة السعر: %s · المصدر: %s · السعر إرشادي وليس عرضاً" % (date(c.get("price_checked_on")), esc(c.get("price_source_name") or ""))) if lang == 0 \
        else ("Price read: %s · source: %s · indicative, not an offer" % (date(c.get("price_checked_on"), 1), esc(c.get("price_source_name") or "")))

def bi(ar, en):
    """Two labels in one element; CSS shows the one that matches the page language."""
    return ('<span class="lang-ar">%s</span><span class="lang-en" lang="en" dir="ltr">%s</span>' % (ar, en))


def credit_line(im):
    """An illustration is labelled as an illustration and credited to nobody."""
    if (im.get("source_name") or "") == "illustrative":
        return ('<span class="lang-ar">صورة توضيحية للطراز، ليست صورة السيارة الفعلية، ولا تُنسب إلى مصدر.</span>'
                '<span class="lang-en" lang="en" dir="ltr">Illustration of the model, not a photograph of the actual car; no source is credited.</span>')
    return photo_credit(im)


def page(c):
    slug = c["slug"]; ims = by.get(c["id"], [])
    listing_ims, commons_ims = photos_split(ims)
    ims = listing_ims + commons_ims
    illustrative = (not listing_ims) and bool(commons_ims)
    generated = any((im.get("source_name") or "") == "illustrative" for im in ims)
    url = "%s/car-%s.html" % (BASE, slug)
    ttl = "%s – السعر والمواصفات والصور | WheelWise" % name(c)
    dsc = desc_ar(c)
    dsc = dsc[:180].rsplit(" ", 1)[0] + "…"
    img0 = ims[0]["public_url"] if ims else BASE + "/img/og-default.png"
    wa = "https://wa.me/?text=" + name(c).replace(" ", "%20") + "%20" + "%s" % BASE
    # Every photo a visitor can open in the gallery gets its own credit line, in the
    # same order as the gallery, so no visible photo is shown without attribution.
    credits = "".join(
        '<li><span class="attr-n" dir="ltr">%d</span> %s</li>' % (i, credit_line(im))
        for i, im in enumerate(ims, 1)) or "<li>لا توجد صور منشورة.</li>"
    src_line_ar = ("السعر من %s في %s، والمواصفات من %s في %s. السعر إرشادي وليس عرضاً للبيع."
                   % (esc(c.get("price_source_name") or "المصدر"), date(c.get("price_checked_on")),
                      esc(c.get("spec_source_name") or c.get("price_source_name") or "المصدر"), date(c.get("spec_checked_on") or c.get("price_checked_on"))))
    src_line_en = ("Price from %s on %s; specifications from %s on %s. The price is indicative, not an offer for sale."
                   % (esc(c.get("price_source_name") or "the source"), date(c.get("price_checked_on"), 1),
                      esc(c.get("spec_source_name") or c.get("price_source_name") or "the source"), date(c.get("spec_checked_on") or c.get("price_checked_on"), 1)))
    pv = c.get("price_source_url") or c.get("spec_source_url") or ""
    lurl, lname, lexact = listing_route(c)
    seller_btn = ""
    slot = ""
    if not ims:
        route = ""
        if lurl:
            read_bi = bi("قراءة " + date(c.get("price_checked_on"), 0), "read " + date(c.get("price_checked_on"), 1))
            route = ('<a class="btn btn-primary" href="%s" target="_blank" rel="noopener noreferrer nofollow">' % esc(lurl)
                     + bi("شوف الإعلان الأصلي", "See the original listing")
                     + ' <span class="arrow">↗</span></a>'
                     + '<span class="seller-note">%s · %s</span>' % (esc(lname), read_bi))
        slot = ('<div class="gallery"><div class="photo-slot"><div class="photo-slot-inner">'
                '<span class="photo-slot-sil">%s</span>'
                '<p class="photo-slot-name">%s</p>'
                '<p class="photo-slot-note">لا توجد صور متاحة لهذا الطراز على الموقع.</p>'
                '%s</div></div></div>' % (sil(c), esc(name(c)), route))
    if lurl and ims:
        label = bi("شوف الإعلان الأصلي", "See the original listing") if lexact else bi("صفحة الماركة على contactcars", "The brand page on contactcars")
        seller_btn = ('<a class="btn btn-primary" href="%s" target="_blank" rel="noopener noreferrer nofollow">'
                      '%s <span class="arrow">↗</span></a>'
                      '<span class="seller-note">%s · %s</span>'
                      % (esc(lurl), label, esc(lname),
                         bi("قراءة " + date(c.get("price_checked_on"), 0), "read " + date(c.get("price_checked_on"), 1))))
    photo_note = ""
    if generated:
        photo_note = ('<p class="photo-flag"><strong>%s</strong> %s</p>' % (
            bi("صورة توضيحية.", "Illustration."),
            bi("لا توجد صورة من إعلان هذا الطراز، والصورة أعلاه توضيحية للطراز وليست صورة السيارة المعروضة.",
               "There is no photo of this trim's listing, so the image above is an illustration of the model, not a photograph of the actual car.")))
    elif illustrative:
        photo_note = ('<p class="photo-flag"><strong>صورة توضيحية.</strong> '
                      'لا توجد صورة من إعلان هذا الطراز، والصورة أعلاه توضيحية للطراز من ويكيميديا كومنز وليست صورة السيارة المعروضة.</p>')
    elif not ims:
        photo_note = ""
    return """<!DOCTYPE html>
<html lang="ar" dir="rtl" translate="no" class="notranslate">
<head>
<meta charset="UTF-8">
<meta name="google" content="notranslate">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{ttl}</title>
<meta name="description" content="{dsc}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="WheelWise">
<meta property="og:title" content="{name} – السعر والمواصفات | WheelWise">
<meta property="og:description" content="{dsc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{img0}">
<meta property="og:locale" content="ar_EG">
<meta property="og:locale:alternate" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#08090A">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700&family=Inter:wght@400;500;600&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="styles.css?v={V}">
<link rel="stylesheet" href="ui.css?v={V}">
{HEAD_SCRIPT}
<script async src="https://www.googletagmanager.com/gtag/js?id=G-FV39ZT3L50"></script>
<script>
window.dataLayer = window.dataLayer || [];
function gtag(){{dataLayer.push(arguments);}}
gtag('js', new Date());
gtag('config', 'G-FV39ZT3L50');
</script>
<script type="application/ld+json">
{ld}
</script>
</head>
<body>
<div id="chrome-top"></div>
<main class="wrap">
<nav class="crumbs"><a href="index.html"><span class="lang-ar">الرئيسية</span><span class="lang-en" lang="en" dir="ltr">Home</span></a><span>/</span><a href="cars.html"><span class="lang-ar">السيارات</span><span class="lang-en" lang="en" dir="ltr">All cars</span></a><span>/</span><span>{name}</span></nav>
<div class="detail">
<div>{photo_note}{gallery}</div>
<div>
<div class="eyebrow">{eyebrow}</div>
<h1>{name}</h1>
<div class="price-line">{price}</div>
{status_block}
<div class="price-note lang-ar">{pcap_ar}</div><div class="price-note lang-en" lang="en" dir="ltr">{pcap_en}</div>
<div class="lang-ar">{ycap_ar}</div><div class="lang-en">{ycap_en}</div>
<div class="car-actions">
{seller_btn}
<button class="btn btn-ghost" type="button" id="saveBtn" aria-pressed="false"><span class="lang-ar">احفظ هذه السيارة</span><span class="lang-en" lang="en" dir="ltr">Save this car</span></button>
<button class="btn btn-ghost" type="button" id="cmpBtn" aria-pressed="false"><span class="lang-ar">أضف إلى المقارنة</span><span class="lang-en" lang="en" dir="ltr">Add to compare</span></button>
<a class="btn btn-ghost" href="{wa}" id="waShare" data-msg="{wa_msg}" target="_blank" rel="noopener"><span class="lang-ar">مشاركة على واتساب</span><span class="lang-en" lang="en" dir="ltr">Share on WhatsApp</span></a>
<span class="wa-num" id="waNum" hidden></span>
<p class="form-msg" id="waMsg" role="status" hidden></p>
<a class="btn btn-primary" href="quiz.html"><span class="lang-ar">ابدأ الاختبار</span><span class="lang-en" lang="en" dir="ltr">Start the quiz</span> <span class="arrow">→</span></a>
</div>
<div class="price-alert">
<p class="pa-title"><span class="lang-ar">تنبيه السعر</span><span class="lang-en" lang="en" dir="ltr">Price alert</span></p>
<p class="pa-lead"><span class="lang-ar">نرسل رسالة على بريد حسابك كل مرة يتغير فيها سعر هذا الطراز لدى المصدر. رسالة واحدة لكل تغيير، ولا شيء غير ذلك.</span><span class="lang-en" lang="en" dir="ltr">We email your account each time the source changes this trim's price. One message per change, nothing else.</span></p>
<button class="btn btn-ghost" type="button" id="alertBtn" aria-pressed="false" disabled><span class="lang-ar">نبّهني عند تغيّر السعر</span><span class="lang-en" lang="en" dir="ltr">Alert me on price changes</span></button>
<p class="form-msg" id="alertMsg" role="status" hidden></p>
<p class="pa-note"><span class="lang-ar">توقف التنبيه في أي وقت من صفحة التنبيهات أو من رابط في الرسالة.</span><span class="lang-en" lang="en" dir="ltr">You can stop an alert at any time from the alerts page or from the link in the email.</span></p>
</div>
</div>
</div>
<section class="lang-ar car-desc"><h2>عن هذه السيارة</h2><p>{dar}</p>{sblock_ar}</section>
<section class="lang-en car-desc" lang="en" dir="ltr"><h2>About this car</h2><p>{den}</p>{sblock_en}</section>
<section class="lang-ar"><h2>سجل السعر</h2>{hist_ar}</section>
<section class="lang-en" lang="en" dir="ltr"><h2>Price history</h2>{hist_en}</section>
<section class="lang-ar attr"><h2>المصدر والحقوق</h2><p>{src_ar}</p><ul class="attr-list">{credits}</ul><p class="spec-note">صور هذا الطراز من مصدرها المذكور أعلاه، وحقوقها لأصحابها. الأسعار والمواصفات تُقرأ من المصدر بتاريخه المذكور، وقد تتغير.</p></section>
<section class="lang-en attr" lang="en" dir="ltr"><h2>Source and credits</h2><p>{src_en}</p><p class="spec-note">Photos come from the sources listed above and remain the property of their owners. Prices and specifications are read from the source on the dates shown and may change.</p></section>
<div class="car-actions"><a class="btn btn-ghost" href="cars.html"><span class="lang-ar">كل السيارات</span><span class="lang-en" lang="en" dir="ltr">All cars</span></a><a class="btn btn-ghost" href="about.html"><span class="lang-ar">عن الموقع</span><span class="lang-en" lang="en" dir="ltr">About the site</span></a></div>
</main>
<div id="chrome-bottom"></div>
<script src="vendor/supabase-js.js"></script>
<script src="supabase-config.js?v={V}"></script>
<script src="i18n.js?v={V}"></script>
<script src="app.js?v={V}"></script>
<script>window.WW_CAR = {wcar};</script>
<script src="car-static.js?v={V}"></script>
</body>
</html>
""".format(ttl=esc(ttl), dsc=esc(dsc), url=url, name=esc(name(c)), img0=esc(img0), V=V, HEAD_SCRIPT=HEAD_SCRIPT,
           ld=jsonld(c, ims, url), gallery=gallery(c, ims, slot),
           eyebrow=('<span class="lang-ar">%s</span><span class="lang-en" lang="en" dir="ltr">%s</span>' % (
               esc(" · ".join([x for x in [lab("band", c.get("budget_band"), 0), str(c["model_year"]), c.get("generation") or ""] if x])),
               esc(" · ".join([x for x in [lab("band", c.get("budget_band"), 1), str(c["model_year"]), c.get("generation") or ""] if x])))),
           price=(('<span class="lang-ar">%s</span><span class="lang-en" lang="en" dir="ltr">%s</span>' % (money(c.get("price_egp"), True), money(c.get("price_egp"), False))) if c.get("price_egp") else ""), pdate=date(c.get("price_checked_on")), psrc=esc(c.get("price_source_name") or ""),
           wa=esc(wa), wa_msg=esc(name(c) + " " + url), dar=esc(desc_ar(c)), den=esc(desc_en(c)),
           photo_note=photo_note, seller_btn=seller_btn, status_block=status_block(c), pcap_ar=price_caption(c, 0), pcap_en=price_caption(c, 1), ycap_ar=year_note(c, 0), ycap_en=year_note(c, 1), sblock_ar=spec_block(c, 0), sblock_en=spec_block(c, 1),
           hist_ar=history_block(c, 0), hist_en=history_block(c, 1), src_ar=src_line_ar, src_en=src_line_en, credits=credits,
           wcar=json.dumps({"slug": slug, "id": c["id"], "images": [im["public_url"] for im in ims[:6]]}, ensure_ascii=False))

# ---------------------------------------------------------------- reduced pages
# The market-only rows and the Kia PV5 carry a price but no published specifications.
# Their page says so plainly, shows the one image with the right label, and has no
# specification table, no gallery and no credit list of its own.
REDUCED_SLUGS = {"kia-pv5-2026-elite"}


def is_reduced(c, ims):
    """The short page is only for the trims it was designed for.

    The earlier illustrative set was made for trims the source publishes no specifications
    for, and those pages were built short. An illustration added under the new
    illustrative_generated evidence does not change a page's shape: a trim that already had a
    full page keeps its specifications, price history and credits, and only gains the
    illustration label. Nothing else about the catalogue changes.
    """
    if c["slug"] in REDUCED_SLUGS:
        return True
    legacy_illustrative = [im for im in ims
                           if (im.get("source_name") or "") == "illustrative"
                           and (im.get("match_evidence") or "") != "illustrative_generated"]
    return bool(legacy_illustrative) and not (c.get("spec_source_name") or "").strip()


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
                  else "المصدر: <a href=\"%s\" rel=\"noopener noreferrer nofollow\" target=\"_blank\">%s</a>" % (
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
           year=esc(str(c.get("model_year") or "")), price=price, labels="\n".join(labels),
           photo=photo, wa=esc("https://wa.me/?text=" + name_.replace(" ", "%20") + "%20" + BASE),
           wa_msg=esc(name_ + " " + url),
           wcar=json.dumps({"slug": slug, "id": c["id"], "images": [im["public_url"] for im in ims[:6]]}, ensure_ascii=False))


def ttl_for(c):
    return "%s – السعر والمواصفات والصور | WheelWise" % name(c)


if __name__ == "__main__":
    n = 0
    for c in cars:
        ims = by.get(c["id"], [])
        html = reduced_page(c) if is_reduced(c, ims) else page(c)
        open(os.path.join(OUT, "car-%s.html" % c["slug"]), "w", encoding="utf-8").write(html)
        n += 1
    # Keep the trim count in the static copy and meta tags equal to the real catalogue.
    real = str(len(cars))
    for name in ("index.html", "cars.html", "about.html"):
        fp = os.path.join(OUT, name)
        if not os.path.exists(fp):
            continue
        t = open(fp, encoding="utf-8").read()
        t2 = re.sub(r"\b\d+ trims from", real + " trims from", t)
        t2 = re.sub(r"\b\d+ (طراز|طرازات)", real + r" \1", t2)
        if t2 != t:
            open(fp, "w", encoding="utf-8").write(t2)
    print("pages", n)
    # The list page reads its rows from the site itself, so the file has to be rebuilt
    # whenever cars.json or images.json changed.
    import subprocess
    subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "make_data.py")], check=True)
