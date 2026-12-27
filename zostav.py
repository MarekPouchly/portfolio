#!/usr/bin/env python3
"""Zloží index.html zo súborov v zdroj/. Spustenie: python3 zostav.py
Upravuje sa len zdroj/, nikdy nie index.html."""
import html, json, re, sys
from pathlib import Path

T = Path(__file__).parent
Z = T / 'zdroj'
e = lambda t: html.escape(t, quote=True)
chyby = []

def treba(cesta):
    if not (T / cesta).is_file():
        chyby.append(f'chýba súbor {cesta}')

def sirka_webp(cesta):
    """Šírka obrázka WebP bez ďalších knižníc."""
    b = (T / cesta).read_bytes()
    typ = b[12:16]
    if typ == b'VP8X':
        return 1 + int.from_bytes(b[24:27], 'little')
    if typ == b'VP8L':
        return 1 + (int.from_bytes(b[21:23], 'little') & 0x3FFF)
    return int.from_bytes(b[26:28], 'little') & 0x3FFF

def karta(p, prva):
    f = p['diel']
    for x in (f'img/{f}.webp', f'img/{f}-l.webp'):
        treba(x)
    if chyby:
        return ''
    styl, s = '', p.get('sirka')
    if s:  # užší diel: menšia šírka, susedia sa prisunú, aby stále vykúkali
        w = round(s * 0.825)
        styl = f' style="--s:{s}%;--S:{w}%"'
    velkosti = '(min-width:900px) 32vw,58vw' if s else '(min-width:900px) 50vw,84vw'
    return (f'<a class="w{" fade" if p.get("strih") else ""}" href="#{p["id"]}" data-k="{p["id"]}" data-n="{e(p["nazov"])}" data-p="{e(p["kratko"])}" aria-label="{e(p["nazov"])}"{styl}>'
            f'<img src="img/{f}.webp" srcset="img/{f}.webp {sirka_webp(f"img/{f}.webp")}w, img/{f}-l.webp {sirka_webp(f"img/{f}-l.webp")}w" sizes="{velkosti}" alt="{e(p["alt"])}" draggable="false"{" fetchpriority=high" if prva else ""} decoding="async"></a>')

def main():
    prace = json.loads((Z / 'prace.json').read_text())
    ids = [p['id'] for p in prace]
    if len(set(ids)) != len(ids):
        chyby.append('dve práce majú rovnaké id')
    for p in prace:
        if not re.fullmatch(r'[a-z0-9-]+', p['id']) or p['id'] == 'stroje':
            chyby.append(f'nevhodné id: {p["id"]}')
        if 'foto' not in p['fotky'][0]:
            chyby.append(f'{p["id"]}: prvá musí byť fotka')
        for x in p['fotky']:
            if x.get('typ') == 'porovnanie':
                treba(f'img/{x["pred"]}.webp'); treba(f'img/{x["po"]}.webp')
            elif x.get('typ') == 'video':
                treba(x['video']); treba(f'img/{x["plagat"]}.webp')
            else:
                treba(f'img/{x["foto"]}.webp'); treba(f'img/{x["foto"]}-v.webp')
    karty = '\n'.join(karta(p, i == 0) for i, p in enumerate(prace))
    if chyby:
        sys.exit('NEZOSTAVENÉ:\n- ' + '\n- '.join(chyby))
    data = {p['id']: {'n': p['nazov'], 'd': p['popis'], 's': p['fotky']} for p in prace}
    casti = {
        'STYL': (Z / 'pismo.css').read_text() + (Z / 'styl.css').read_text(),
        'DIELY': karty,
        'NAZVY': ''.join(f'<button>{e(p["nazov"])}</button>' for p in prace),
        'PRVY_ID': prace[0]['id'], 'PRVY_NAZOV': e(prace[0]['nazov']), 'PRVY_KRATKO': e(prace[0]['kratko']),
        'PRACE': json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'),
        'SKRIPT': (Z / 'skript.js').read_text(),
    }
    s = re.sub(r'\{\{(\w+)\}\}', lambda m: casti[m.group(1)], (Z / 'stranka.html').read_text())
    (T / 'index.html').write_text(s)
    pouzite = set(re.findall(r'img/[\w.-]+', s)) | {f'img/{x[k]}{v}.webp' for p in prace for x in p['fotky'] for k in ('foto', 'pred', 'po', 'plagat') if k in x for v in (('', '-v') if k == 'foto' else ('',))}
    navyse = sorted(str(f.relative_to(T)) for f in (T / 'img').iterdir() if str(f.relative_to(T)) not in pouzite)
    # kalkulačka: menu a jeho štýl sa preberajú z hlavnej stránky, aby boli vždy rovnaké
    menu = re.search(r'<nav aria-label="Hlavná">.*?</nav><div id="scrim"></div>\n<div id="msg" hidden>.*?</div>\n', s, re.S).group(0)
    menu = menu.replace('id="logo" href="#"', 'id="logo" href="../"').replace('href="#" id="n1"', 'href="../" id="n1"').replace('href="#stroje"', 'href="../#stroje"').replace('href="kalkulacka/"', 'href="./"')
    riadky, blok = [], None
    for r in (Z / 'styl.css').read_text().splitlines():
        if r.startswith('@media'):
            blok = [r]
        elif blok is not None and r == '}':
            if len(blok) > 1:
                riadky += blok + ['}']
            blok = None
        elif r.startswith(('@view-transition', '@keyframes ms')) or re.match(r'[^{]*(\bnav\b|#logo|#cap3|#mb|#scrim|#msg|\.gl\b|\.ig\b|body\.ms)', r) and not r.startswith(('/*', '#det', '.cmp')):
            (riadky if blok is None else blok).append(r)
    kusy = {'MENU': menu, 'MENU_STYL': '\n'.join(riadky), 'CENNIK': (T / 'kalkulacka/cennik.js').read_text(), 'CENA': (T / 'kalkulacka/cena.js').read_text()}
    kusy.update({a: (Z / b).read_text() for a, b in (('PISMO', 'pismo.css'), ('STYL', 'kalkulacka.css'), ('SKRIPT', 'kalkulacka.js'))})
    k = re.sub(r'\{\{(\w+)\}\}', lambda m: kusy[m.group(1)], (Z / 'kalkulacka.html').read_text())
    (T / 'kalkulacka/index.html').write_text(k)
    print(f'index.html: {len(s) // 1024} kB, prác: {len(prace)}' + (f'\nnepoužité obrázky: {", ".join(navyse)}' if navyse else ''))

main()
