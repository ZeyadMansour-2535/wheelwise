"""Rewrite internal .html links to their extensionless form.

Cloudflare Pages 308s /cars.html to /cars, so every internal .html link costs a redirect
hop. This walks the hand-written pages, the JS that builds links, and the build templates
that generate the car pages, so a rebuild keeps the new shape.

index.html becomes "./" (the directory itself); every other page loses ".html".
Only links whose target is a real page in this repo are touched.
"""
import glob
import os
import re

os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

pages = {os.path.basename(p) for p in glob.glob('*.html')}
changed = []


def map_target(name):
    if name == 'index.html':
        return './'
    return name[:-5]


def rewrite_attrs(text):
    """href="x.html" and src="x.html" in HTML and in the JS template strings."""
    def one(m):
        attr, quote, value = m.group(1), m.group(2), m.group(3)
        if '://' in value or value.startswith('//') or value.startswith('#'):
            return m.group(0)
        base, _, rest = value.partition('?')
        if base not in pages:
            return m.group(0)
        return '%s=%s%s%s' % (attr, quote, map_target(base) + ('?' + rest if rest else ''), quote)
    return re.sub(r'(href|src)=(["\'])([^"\']+)\2', one, text)


def rewrite_absolute(text):
    """canonical, og:url and sitemap entries carry the full address."""
    def one(m):
        url = m.group(1)
        if url.endswith('/index.html'):
            return m.group(0).replace(url, url[:-len('index.html')])
        name = url.rsplit('/', 1)[-1]
        if name in pages and name != 'index.html':
            return m.group(0).replace(url, url[:-5])
        return m.group(0)
    return re.sub(r'https://wheelwise\.weblet\.tech(/[^\s"\'<>]*)', one, text)


for path in sorted(glob.glob('*.html')) + ['app.js', 'chat.js', 'quiz.js',
                                           'build/gen3.py', 'build/gen4.py',
                                           'build/make_sitemap.py']:
    if not os.path.exists(path):
        continue
    src = open(path, encoding='utf-8').read()
    out = rewrite_attrs(src)
    out = rewrite_absolute(out)
    if out != src:
        open(path, 'w', encoding='utf-8').write(out)
        changed.append(path)

print('files rewritten:', len(changed))
print(changed[:8])
left = 0
for path in sorted(glob.glob('*.html')):
    s = open(path, encoding='utf-8').read()
    for m in re.finditer(r'(?:href|src)=["\']([^"\']*\.html)(?:[?#][^"\']*)?["\']', s):
        if m.group(1) != '404.html':
            left += 1
print('remaining .html links in pages (excluding 404):', left)
