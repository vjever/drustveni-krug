#!/usr/bin/env python3
import re, glob
pat = re.compile(r'<a\b[^>]*href=["\']dogadaji\.html["\'][^>]*>.*?</a>', re.I | re.S)
for f in glob.glob('*.html'):
    if f.startswith('galerija'): continue
    s = open(f, encoding='utf-8').read()
    if 'galerija.html' in s:
        print('vec ima:', f); continue
    def rep(m):
        a = m.group(0)
        c = re.search(r'class=["\']([^"\']*)["\']', a)
        c = re.sub(r'\bactive\b', '', c.group(1)).strip() if c else ''
        return a + '\n      <a href="galerija.html"' + (' class="%s"' % c if c else '') + '>Galerija</a>'
    new, n = pat.subn(rep, s, count=1)
    if n:
        open(f, 'w', encoding='utf-8').write(new); print('azurirano:', f)
    else:
        print('NEMA linka na dogadaji.html u:', f)
