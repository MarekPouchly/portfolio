#!/usr/bin/env python3
"""Pripraví fotky práce pre web. Zahodí údaje z fotky (aj polohu) a otočí ju správne.

  python3 nastroje/foto.py fotka IMG.jpg meno [stredX stredY]      bežná fotka z miesta; stred výrezu 0 až 1
  python3 nastroje/foto.py pozadie vystrihnuty.png meno            diel bez pozadia na spoločné sivé pozadie
  python3 nastroje/foto.py porovnanie PRED.jpg PO.jpg meno         dve fotky z rovnakého miesta -> meno-pred, meno-po

Vystrihnutie dielu (z Pythonu): from foto import nacitaj, vystrihni, uloz_png
  uloz_png(vystrihni(nacitaj('IMG.jpg'), [[(x,y),...]], diery=[[...]]), 'diel.png')"""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageOps

IMG = Path(__file__).resolve().parent.parent / 'img'
# spoločné pozadie (BGR), odmerané z fotky lišty; všetky vystrihnuté diely musia mať toto isté
POZADIE = np.array([[185.00999450683594, 175.24600219726562, 167.5449981689453], [-10.57800006866455, -10.515999794006348, -9.946000099182129], [-31.166000366210938, -31.288999557495117, -29.5049991607666], [3.684000015258789, 3.385999917984009, 2.812999963760376], [4.771999835968018, 4.434000015258789, 3.4159998893737793], [0.2919999957084656, 0.23100000619888306, 0.3230000138282776], [-0.40400001406669617, -0.2639999985694885, -0.37299999594688416], [-0.11900000274181366, -0.0820000022649765, -0.1340000033378601], [0.2980000078678131, 0.18299999833106995, 0.23000000417232513], [-32.9010009765625, -32.84199905395508, -31.451000213623047], [3.625, 3.2309999465942383, 2.619999885559082], [11.03600025177002, 9.892999649047852, 8.239999771118164], [-0.289000004529953, -0.21799999475479126, -0.30399999022483826], [0.2750000059604645, 0.20100000500679016, 0.28299999237060547], [5.736000061035156, 5.3979997634887695, 4.7779998779296875]])

def nacitaj(cesta, max_strana=3000):
    im = ImageOps.exif_transpose(Image.open(cesta)).convert('RGB')
    im.thumbnail((max_strana, max_strana), Image.LANCZOS)
    return np.array(im)

def uloz(im, meno, q=84):
    IMG.mkdir(exist_ok=True)
    im = im if isinstance(im, Image.Image) else Image.fromarray(im)
    im.save(IMG / f'{meno}.webp', quality=q, method=6)
    print(f'img/{meno}.webp', im.size)

def uloz_png(rgba, cesta):
    Image.fromarray(rgba, 'RGBA').save(cesta)

def K(n): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))

def vystrihni(rgb, obrysy, diery=(), von=9, dnu=15, kroky=5):
    """Vystrihne diel podľa hrubých mnohouholníkov okolo neho; vráti RGBA."""
    p = np.zeros(rgb.shape[:2], np.uint8)
    for o in obrysy: cv2.fillPoly(p, [np.array(o, np.int32)], 255)
    for d in diery: cv2.fillPoly(p, [np.array(d, np.int32)], 0)
    m = np.zeros_like(p); m[cv2.dilate(p, K(von)) > 0] = 2; m[p > 0] = 3; m[cv2.erode(p, K(dnu)) > 0] = 1
    cv2.grabCut(rgb[..., ::-1].copy(), m, None, np.zeros((1, 65)), np.zeros((1, 65)), kroky, cv2.GC_INIT_WITH_MASK)
    f = ((m == 1) | (m == 3)).astype(np.uint8) * 255
    f = cv2.morphologyEx(cv2.morphologyEx(f, cv2.MORPH_OPEN, K(5)), cv2.MORPH_CLOSE, K(7))
    a = np.clip((cv2.GaussianBlur(f, (0, 0), 1.5) / 255. - .45) / .45, 0, 1)
    return np.dstack([rgb, (a * 255).astype(np.uint8)])

def pozadie(h, w):
    v, u = np.mgrid[0:150, 0:200].astype(np.float32); u = u / 199 * 2 - 1; v = v / 149 * 2 - 1
    t = np.stack([u**i * v**j for i in range(5) for j in range(5 - i)], -1)
    return cv2.resize((t @ POZADIE).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)[..., ::-1]

def na_pozadie(rgba, W, H, sirka, x, y, tien=.6):
    """Diel so šírkou `sirka` px a stredom v x, y na spoločnom pozadí s mäkkým tieňom."""
    a = rgba[..., 3].astype(np.float32) / 255; Y, X = np.where(a > .05)
    s = min(sirka / (X.max() - X.min()), H * .72 / (Y.max() - Y.min()))
    dx, dy = x - (X.min() + X.max()) / 2 * s, y - (Y.min() + Y.max()) / 2 * s
    M = np.float32([[s, 0, dx], [0, s, dy]]); f = cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC
    pre = np.dstack([rgba[..., :3].astype(np.float32) * a[..., None], a])
    if s < .5:  # zmenšenie bez zubatých hrán
        k = max(1, int(.5 / s)); pre = cv2.resize(pre, None, fx=1 / k, fy=1 / k, interpolation=cv2.INTER_AREA); M[:, :2] *= k
    c = cv2.warpAffine(pre, M, (W, H), flags=cv2.INTER_LINEAR if s < 1 else f); A = np.clip(c[..., 3:], 0, 1); k = W / 1500
    P = lambda px, py, r: cv2.GaussianBlur(cv2.warpAffine(A[..., 0], np.float32([[1, 0, px * k], [0, 1, py * k]]), (W, H)), (0, 0), r * k)
    o = pozadie(H, W) * (1 - np.maximum(P(8, 26, 24) * tien, P(2, 7, 6) * tien * .75))[..., None] * (1 - A) + c[..., :3]
    o += np.random.default_rng(3).normal(0, .7, (H, W, 1))
    return np.clip(o, 0, 255).astype(np.uint8)

def vyrez(rgb, w, h, sx=.5, sy=.5):
    H, W = rgb.shape[:2]; s = min(W / w, H / h); cw, ch = int(w * s), int(h * s)
    x = int(np.clip(sx * W - cw / 2, 0, W - cw)); y = int(np.clip(sy * H - ch / 2, 0, H - ch))
    c = rgb[y:y + ch, x:x + cw]
    return cv2.resize(c, (w, h), interpolation=cv2.INTER_AREA) if s > 1 else c  # nezväčšuje

def main(a):
    if len(a) >= 3 and a[0] == 'fotka':
        r = nacitaj(a[1]); s = [float(v) for v in a[3:5]] or [.5, .5]
        uloz(vyrez(r, 1600, 1200, *s), a[2]); uloz(vyrez(r, 1080, 1350, *s), a[2] + '-v')
    elif len(a) == 3 and a[0] == 'pozadie':
        r = np.array(Image.open(a[1]).convert('RGBA'))
        uloz(na_pozadie(r, 1600, 1200, 1130, 800, 590), a[2]); uloz(na_pozadie(r, 1400, 1850, 1010, 700, 740), a[2] + '-v')
    elif len(a) == 4 and a[0] == 'porovnanie':
        for f, k in ((a[1], 'pred'), (a[2], 'po')): uloz(vyrez(nacitaj(f), 1350, 1195), f'{a[3]}-{k}')
    else: sys.exit(__doc__)

if __name__ == '__main__': main(sys.argv[1:])
