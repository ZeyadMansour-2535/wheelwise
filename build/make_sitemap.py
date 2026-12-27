# Rebuilds sitemap.xml from the pages that actually exist in the repo.
# Public pages only: the account, auth, admin and redirect stubs are not pages a
# visitor should arrive at from a search result, so they stay out.
import datetime
import os

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
BASE = "https://wheelwise.weblet.tech"

# 404 is not a page; 11/21/31/51 are redirect stubs; the rest are behind sign-in or
# are a visitor's own data.
SKIP = {
    "404.html", "11.html", "21.html", "31.html", "51.html",
    "account.html", "admin.html", "alerts.html", "confirm.html",
    "password.html", "reset.html", "signin.html", "signup.html", "results.html",
}

today = datetime.date.today().isoformat()
pages = [f for f in sorted(os.listdir(REPO)) if f.endswith(".html") and f not in SKIP]


def prio(f):
    if f.startswith("car-"):
        return "0.7"
    if f in ("index.html", "cars.html"):
        return "1.0"
    return "0.6"


out = ['<?xml version="1.0" encoding="UTF-8"?>',
       '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
for f in pages:
    # Pages serves these extensionless; a .html address would only 308 to it.
    loc = BASE + '/' + ('' if f == 'index.html' else f[:-5])
    out.append('  <url><loc>%s</loc><lastmod>%s</lastmod><priority>%s</priority></url>'
               % (loc, today, prio(f)))
out.append('</urlset>')
with open(os.path.join(REPO, "sitemap.xml"), "w", encoding="utf-8") as fh:
    fh.write("\n".join(out) + "\n")
print("urls", len(pages))
