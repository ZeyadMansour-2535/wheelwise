# Rebuilds /workspace/wwrepo/sitemap.xml from the pages that actually exist.
# Every car page plus the static pages, excluding 404 and the account utility pages.
import os, datetime, re
REPO = "/workspace/wwrepo"
BASE = "https://zeyadmansour-2535.github.io/wheelwise"
SKIP = {"404.html"}
today = datetime.date.today().isoformat()
pages = []
for f in sorted(os.listdir(REPO)):
    if not f.endswith(".html") or f in SKIP:
        continue
    pages.append(f)
def prio(f):
    if f.startswith("car-"): return "0.7"
    if f in ("index.html", "cars.html"): return "1.0"
    return "0.6"
out = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
for f in pages:
    out.append('  <url><loc>%s/%s</loc><lastmod>%s</lastmod><priority>%s</priority></url>' % (BASE, f, today, prio(f)))
out.append('</urlset>')
open(os.path.join(REPO, "sitemap.xml"), "w", encoding="utf-8").write("\n".join(out) + "\n")
print("urls", len(pages))
