#!/usr/bin/env python3
"""Gjør om sidene fra designutkastet (*.dc.html) til vanlige nettsider i public/.

Bruk:  python3 tools/convert.py <mappe med .dc.html-filer> <mappe med media>

- Sidene legges på pene adresser (se PAGES).
- Lenker mellom sidene og bildeadresser (/_blob/<id>) skrives om.
- Malen kjøres i nettleseren av public/js/dc-lite.js (med Preact).
"""
import os
import re
import shutil
import sys
import json

SRC, MEDIA = sys.argv[1], sys.argv[2]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')

PAGES = {
    'Main.dc.html': ('index.html', '/'),
    'HagerstrandBilder.dc.html': ('hagerstrand/bilder/index.html', '/hagerstrand/bilder/'),
    'Sjoboden.dc.html': ('kvalheim/index.html', '/kvalheim/'),
    'BovagenBilder.dc.html': ('kvalheim/bilder/index.html', '/kvalheim/bilder/'),
    'Gaesteinfo.dc.html': ('kvalheim/gaesteinfo/index.html', '/kvalheim/gaesteinfo/'),
}
LINKS = {name: url for name, (_, url) in PAGES.items()}
LINKS['Bestilling.dc.html'] = '/bestill/'
NOINDEX = {'Gaesteinfo.dc.html'}

# Ekte filtype for hvert bilde/film, slik at /media/<id>.<ext> får riktig type
ext_of = {os.path.splitext(f)[0]: os.path.splitext(f)[1] for f in os.listdir(MEDIA)}


def rewrite(text):
    # /_blob/<id> -> /media/<id>.<ext>
    def blob(m):
        i = m.group(1)
        if i not in ext_of:
            raise SystemExit(f'Mangler media for {i}')
        return f'/media/{i}{ext_of[i]}'
    text = re.sub(r'/_blob/([a-f0-9]{32})', blob, text)
    # Lenker mellom sidene, også inne i sidens kode
    for name, url in LINKS.items():
        text = re.sub(re.escape(name) + r'(?=[?#"\'])', url, text)
    text = text.replace('/#', '/#')
    return text


def section(pattern, text, flags=re.S):
    m = re.search(pattern, text, flags)
    return m.group(1) if m else ''


used = set()
for name, (out, url) in PAGES.items():
    src = open(os.path.join(SRC, name), encoding='utf-8').read()
    used.update(re.findall(r'/_blob/([a-f0-9]{32})', src))
    src = rewrite(src)

    lang = section(r'<html[^>]*\blang="([^"]+)"', src) or 'de'
    title = section(r'<title>(.*?)</title>', src)
    xdc = section(r'<x-dc>(.*)</x-dc>', src)
    helmet = section(r'<helmet>(.*?)</helmet>', xdc)
    m = re.search(r'<script type="text/x-dc"[^>]*?(?:data-props=\'([^\']*)\')?[^>]*>(.*?)</script>', src, re.S)
    props_json, code = (m.group(1) or '{}'), m.group(2)
    json.loads(props_json)  # sjekk at det er gyldig

    robots = '<meta name="robots" content="noindex">\n' if name in NOINDEX else ''
    html = f'''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
{robots}{helmet.strip()}
</head>
<body>
<div id="app"></div>
<template id="dc-tpl"><x-dc>{xdc}</x-dc></template>
<script src="/js/preact.min.js"></script>
<script src="/js/dc-lite.js"></script>
<script>
{code.strip()}
DCLite.mount(Component, {props_json});
</script>
</body>
</html>
'''
    dst = os.path.join(ROOT, out)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    open(dst, 'w', encoding='utf-8').write(html)
    print(f'{name:28} -> {url}')

os.makedirs(os.path.join(ROOT, 'media'), exist_ok=True)
for i in sorted(used):
    shutil.copy(os.path.join(MEDIA, i + ext_of[i]), os.path.join(ROOT, 'media', i + ext_of[i]))
print(f'{len(used)} bilder og filmer kopiert til public/media/')
