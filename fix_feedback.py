import re

# 1. The feedback function needs the same Authorization header the chat and
#    record_visit calls already send, otherwise the Supabase gateway answers 401.
p = 'app.js'
s = open(p, encoding='utf-8').read()
old = 'headers: { "Content-Type": "application/json", apikey: window.WW_CONFIG.supabaseAnonKey },'
new = ('headers: { "Content-Type": "application/json", apikey: window.WW_CONFIG.supabaseAnonKey, '
       'Authorization: "Bearer " + window.WW_CONFIG.supabaseAnonKey },')
assert s.count(old) == 1, s.count(old)
s = s.replace(old, new)
s = s.replace('var BUILD = "20261226-017";', 'var BUILD = "20261227-018";')
open(p, 'w', encoding='utf-8').write(s)

# 2. version markers
p = 'build/gen3.py'
s = open(p, encoding='utf-8').read().replace('V = "20261226-017"', 'V = "20261227-018"')
open(p, 'w', encoding='utf-8').write(s)

p = 'version.json'
s = open(p, encoding='utf-8').read().replace('20261226-017', '20261227-018')
open(p, 'w', encoding='utf-8').write(s)

s = open('app.js', encoding='utf-8').read()
print('BUILD bumped:', 'var BUILD = "20261227-018";' in s)
print('feedback auth count:', s.count('Authorization: "Bearer " + window.WW_CONFIG.supabaseAnonKey'))
