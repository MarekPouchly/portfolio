# Ako je stránka spravená

`index.html` sa neupravuje ručne. Skladá ho `python3 zostav.py` zo súborov:

| súbor | čo v ňom je |
|---|---|
| `zdroj/prace.json` | všetky práce: názvy, texty, fotky, poradie |
| `zdroj/stranka.html` | kostra stránky, menu, Vybavenie |
| `zdroj/styl.css` | vzhľad, rozdelený podľa zariadení |
| `zdroj/skript.js` | listovanie, menu, otváranie prác |
| `zdroj/pismo.css` | vložené písmo Inter Tight (slovenské znaky) |

## Pridanie práce

1. Diel na úvod: zo STL `render.mjs` + `zelena.py render`, inak z fotky `foto.vystrihni` + `zelena.py fotka`. Vzniknú `img/zel-ID.webp` a `img/zel-ID-l.webp`.
2. Fotky do projektu: `foto.py fotka | pozadie | porovnanie`. Každá fotka má dva súbory, `meno.webp` (počítač) a `meno-v.webp` (telefón).
3. Zápis do `zdroj/prace.json`:

```json
{"id": "drziak", "nazov": "Držiak na lampu", "kratko": "Jedna veta pod názvom", "popis": "Dve krátke vety v otvorenej práci.",
 "diel": "zel-drziak", "alt": "Čo je na obrázku", "sirka": 80,
 "fotky": [
  {"foto": "drziak", "popis": "Hotový na mieste"},
  {"typ": "porovnanie", "popis": "Potiahni a porovnaj", "pred": "drziak-pred", "po": "drziak-po", "altPred": "Pôvodný", "altPo": "Nový", "y": 50},
  {"typ": "video", "popis": "Ako vznikal", "video": "drziak.mp4", "plagat": "drziak-plagat", "alt": "Opis videa"}
 ]}
```

`sirka` len pri dieli vyššom ako širšom (napíše ju `zelena.py`), `strih: true` len ak má diel vpravo plynulo zmiznúť. Prvá musí byť fotka.

4. `python3 zostav.py` a potom `node nastroje/test.mjs`. Nasadiť len po `VŠETKO V PORIADKU`.

Ak sa zmení obrázok, dať mu nové meno, inak telefóny ešte chvíľu ukazujú starý.

## Úprava vzhľadu alebo kódu

Pred zmenou si odložiť kópiu a po nej spustiť `node nastroje/porovnaj.mjs STARÝ_PRIEČINOK .` Vypíše každý rozdiel v štýloch, polohe a obraze na 14 veľkostiach obrazovky.

Potrebné: Python s `opencv-python-headless numpy pillow`, Node s `playwright` a `three@0.128.0`.

## Kalkulačka ceny

`kalkulacka/` je samostatná stránka. Vzhľad a texty: `zdroj/kalkulacka.{html,css,js}`, skladá ju `zostav.py`. Ceny sa menia iba v `kalkulacka/cennik.js`, skúšať sa dajú na adrese `kalkulacka/#cennik`. Výpočet hmotnosti a času je v `kalkulacka/rez.js` (rozreže model na vrstvy), cena v `kalkulacka/cena.js`. STEP číta knižnica occt-import-js (LGPL 2.1), náhľad kreslí three.js (MIT).
