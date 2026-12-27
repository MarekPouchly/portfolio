#!/usr/bin/env python3
"""Diel na úvodnú obrazovku v zelenej farbe loga: img/zel-ID.webp a img/zel-ID-l.webp.

  python3 nastroje/zelena.py fotka diel.png ID          diel vystrihnutý z fotky (RGBA)
  python3 nastroje/zelena.py render r.raw ID            výstup z render.mjs (najpresnejšie, z STL)

Časti, ktoré sa netlačia (kov, plexisklo), nechať v pôvodnej farbe: --maska maska.png, biele = zafarbiť.
Kontrola zblízka vedľa originálu sa ukladá do /tmp/zelena-ID.png; vždy si ju pozri."""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image

IMG = Path(__file__).resolve().parent.parent / 'img'
X = [0, .12, .4, .68, .86, 1]
C = np.array([(28, 42, 4), (66, 94, 8), (136, 184, 20), (196, 250, 44), (214, 255, 96), (242, 255, 190)], float)

def lime(t):
    """Svetlosť 0 až 1 na odtieň zeleného filamentu; .68 je presne farba loga."""
    t = np.clip(t, 0, 1); return np.dstack([np.interp(t, X, C[:, i]) for i in range(3)]).astype(np.float32)

g = lambda q, s: cv2.GaussianBlur(q, (0, 0), s)
nb = lambda i, s, m: g(i * m, s) / np.maximum(g(m, s), 1e-4)

def hladky_obrys(q, s, roh):
    """Vyhladí zubatý obrys, ostré rohy nechá ostré."""
    p = q[:, 0].astype(np.float64)
    def f(s):
        r = int(4 * s); k = np.exp(-.5 * (np.arange(-r, r + 1) / s)**2); k /= k.sum()
        z = np.concatenate([p] * (2 * r // len(p) + 3)); n = len(p) * (r // len(p) + 1)
        return np.stack([np.convolve(z[n - r:n + len(p) + r, i], k, 'valid') for i in (0, 1)], 1)
    e = f(s); d = np.linalg.norm(p - e, axis=1); w = np.clip((d - roh) / roh, 0, 1)
    w = np.convolve(np.r_[w[-20:], w, w[:20]], np.ones(41) / 41, 'valid') if len(w) > 40 else w
    return e * (1 - w[:, None]) + f(2.5) * w[:, None]

def z_fotky(rgba, maska=None, obrys=16, jas=0.):
    K, P = 2, 12
    im = np.pad(rgba, ((P, P), (P, P), (0, 0)))
    c = cv2.resize(im[..., :3], None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC).astype(np.float32)
    a = cv2.resize(im[..., 3], None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255
    zm = np.ones(a.shape, np.float32) if maska is None else cv2.resize(np.pad(maska, P), (a.shape[1], a.shape[0])).astype(np.float32) / 255
    H = ((a > .5) & (zm > .5)).astype(np.uint8)
    cs, hi = cv2.findContours(H, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); mh = np.zeros(H.shape, np.uint8)
    for q, t in sorted(zip(cs, hi[0]), key=lambda z: z[1][3] >= 0):
        if cv2.contourArea(q) > 900:
            cv2.fillPoly(mh, [np.round((hladky_obrys(q, obrys, 5) + .5) * 16).astype(np.int32)], 0 if t[3] >= 0 else 255, cv2.LINE_AA, 4)
    mh = g(mh.astype(np.float32) / 255, .9); ok = cv2.erode(H, np.ones((13, 13))).astype(np.float32); vs = np.maximum(ok, 1e-4 * H)
    # svetlosť bez ohľadu na farbu plastu, rozložená tak, aby čierny, biely aj farebný diel vyšli rovnako
    L = .5 * c.max(2) + .5 * (c @ np.float32([.3, .59, .11]))
    q = np.percentile(L[ok > 0], [2, 10, 25, 50, 75, 90, 98]) + np.arange(7) * .01
    I = nb(np.interp(L, q, [.30, .38, .46, .54, .63, .71, .79]).astype(np.float32), 1., vs)
    md = (cv2.medianBlur(np.clip(I * 200 + 20, 0, 255).astype(np.uint8), 15).astype(np.float32) - 20) / 200  # bez bodiek z odleskov
    b = cv2.bilateralFilter(cv2.bilateralFilter(md, 15, .07, 7), 31, .045, 13); b = nb(b, 1.4, vs)
    t = b + .5 * (b - nb(b, 46, vs)) + .38 * nb(np.clip(I - md, -.10, .06), .9, vs) + jas - .04  # hĺbka tieňov a jemné vrstvy tlače
    t = np.where(ok > 0, t, nb(t, 5, ok + 1e-6)); e = g(mh, 3.2); t += np.clip(np.roll(e, -4, 0) - np.roll(e, 4, 0), -1, 1) * .10
    zel = lime(np.clip(t, .12, .86)); zv = a * (1 - cv2.dilate(H, np.ones((5, 5)))) if maska is not None else np.zeros_like(a)
    al = mh + zv * (1 - mh); rgb = zel * mh[..., None] + c * (zv * (1 - mh))[..., None]
    R = cv2.resize(np.dstack([rgb, al * 255]), (im.shape[1], im.shape[0]), interpolation=cv2.INTER_AREA)
    R[..., :3] /= np.maximum(R[..., 3:] / 255, 1e-3)
    return R.clip(0, 255).astype(np.uint8)

def z_renderu(cesta):
    r = np.fromfile(cesta, np.uint8).reshape(1600, 2400, 4).astype(np.float32) / 255
    ao = cv2.bilateralFilter(r[..., 0], 7, .05, 3); key = g(r[..., 1], .7); a = r[..., 3]
    t = np.interp(.52 * ao / .42 + .55 * key, [0, .12, .3, .5, .72, .92, 1.15], [.10, .22, .37, .51, .625, .70, .77]) + .30 * r[..., 2]
    return np.dstack([lime(t), a * 255]).clip(0, 255).astype(np.uint8)

def uloz(rgba, ident):
    y, x = np.where(rgba[..., 3] > 8); im = Image.fromarray(rgba[y.min():y.max() + 1, x.min():x.max() + 1], 'RGBA')
    pomer = im.width / im.height
    im.thumbnail((1300, 1300), Image.LANCZOS); im.save(IMG / f'zel-{ident}-l.webp', quality=90, method=6)
    m = im.copy(); m.thumbnail((800, 800) if pomer >= 1.27 else (640, 640), Image.LANCZOS); m.save(IMG / f'zel-{ident}.webp', quality=90, method=6)
    print(f'img/zel-{ident}.webp', m.size, '+ -l', im.size)
    if pomer < 1.27: print(f'do prace.json pridaj "sirka": {max(50, round(79 * pomer))}  (diel je skôr do výšky)')

if __name__ == '__main__':
    v = sys.argv[1:]; m = None
    if '--maska' in v: i = v.index('--maska'); m = np.array(Image.open(v[i + 1]).convert('L')); del v[i:i + 2]
    if len(v) != 3 or v[0] not in ('fotka', 'render'): sys.exit(__doc__)
    if v[0] == 'fotka':
        src = np.array(Image.open(v[1]).convert('RGBA')); out = z_fotky(src, m)
        W = Image.new('RGB', (src.shape[1] * 2, src.shape[0]), (110, 122, 145))
        for i, q in enumerate((src, out)): q = Image.fromarray(q, 'RGBA'); W.paste(q, (i * src.shape[1], 0), q)
    else:
        out = z_renderu(v[1]); q = Image.fromarray(out, 'RGBA'); W = Image.new('RGB', q.size, (110, 122, 145)); W.paste(q, (0, 0), q)
    W.save(f'/tmp/zelena-{v[2]}.png'); uloz(out, v[2])
