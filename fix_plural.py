import io

# ---- plural strings: the count goes through the site's own car/model plural helper
p = 'i18n.js'
s = open(p, encoding='utf-8').read()
pairs = [
    ('view_all_cars: "View all {n} cars",', 'view_all_cars: "View all {cars}",'),
    ('view_all_cars: "اعرض كل السيارات ({n})",', 'view_all_cars: "اعرض كل السيارات ({cars})",'),
    ('"cmp_ready": "{n} cars compared",', '"cmp_ready": "{cars} compared",'),
    ('"cmp_ready": "{n} سيارات في المقارنة",', '"cmp_ready": "{cars} في المقارنة",'),
    ('"chat_found": "{n} models match. The cheapest three:",', '"chat_found": "{models} match. The cheapest three:",'),
    ('"chat_found": "{n} موديل مطابق. أرخص ثلاثة:",', '"chat_found": "{models} مطابق. أرخص ثلاثة:",'),
    ('chat_found_all: "{n} models match, all of them:"', 'chat_found_all: "{models} match, all of them:"'),
    ('chat_found_all: "{n} موديل مطابق، وكلها:"', 'chat_found_all: "{models} مطابق، وكلها:"'),
]
for old, new in pairs:
    assert s.count(old) == 1, (old, s.count(old))
    s = s.replace(old, new)
open(p, 'w', encoding='utf-8').write(s)

# call sites
p = 'chat.js'
s = open(p, encoding='utf-8').read()
old = 'var text = models.length <= 3 ? W.t("chat_found_all", { n: models.length }) : W.t("chat_found", { n: models.length });'
new = 'var modelsText = W.modelsWord(models.length);\n        var text = models.length <= 3 ? W.t("chat_found_all", { models: modelsText }) : W.t("chat_found", { models: modelsText });'
assert s.count(old) == 1
open(p, 'w', encoding='utf-8').write(s.replace(old, new))

p = 'compare.html'
s = open(p, encoding='utf-8').read()
old = 'sub.textContent = cars.length === 1 ? W.t("cmp_one_more") : W.t("cmp_ready", { n: cars.length });'
new = 'sub.textContent = cars.length === 1 ? W.t("cmp_one_more") : W.t("cmp_ready", { cars: W.carsWord(cars.length) });'
assert s.count(old) == 1
open(p, 'w', encoding='utf-8').write(s.replace(old, new))

p = 'index.html'
s = open(p, encoding='utf-8').read()
old = 'W.t("view_all_cars", { n: groups.length })'
new = 'W.t("view_all_cars", { cars: W.carsWord(groups.length) })'
assert s.count(old) == 1
open(p, 'w', encoding='utf-8').write(s.replace(old, new))

print('plural strings done')
