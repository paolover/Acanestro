"""Cerca su Wikipedia/Wikimedia Commons una foto con licenza libera per ogni giocatore e scrive data/photos.json.
Accetta una voce solo se parla di un cestista e la data di nascita coincide con quella del roster."""
import json, re, time, html, urllib.request, urllib.parse, urllib.error, pathlib
DATA = pathlib.Path(__file__).resolve().parent.parent / 'data'
MESI = 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split()
FINE = time.time() + 20 * 60   # dopo 20 minuti smette di cercare e salva quello che ha trovato
FREE = re.compile(r'^(cc0|cc by(-sa)? \d|public domain|pd|gfdl|attribution)', re.I)

def q(**p):
    u = 'https://it.wikipedia.org/w/api.php?' + urllib.parse.urlencode({**p, 'action': 'query', 'format': 'json', 'formatversion': 2, 'maxlag': 5})
    for _ in range(8):
        try:
            time.sleep(1.5)
            r = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Acanestro/1.0 (personal non-commercial app) python-urllib'}), timeout=25))
            if 'error' in r: print(r['error'].get('code'), flush=True); time.sleep(6); continue
            return r.get('query', {})
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            print('attesa', e.headers.get('retry-after'), flush=True)
            time.sleep(int(e.headers.get('retry-after') or 10) + 3)
        except (urllib.error.URLError, TimeoutError): time.sleep(5)
    raise RuntimeError('Wikipedia non risponde')

def ok(page, p):
    t = page.get('extract', '')[:600].lower(); y, m, d = p['born'].split('-')
    return 'cestista' in t and re.search(rf"\b{int(d)}º? {MESI[int(m)-1]} {y}\b", t)

players = [p for r in json.loads((DATA / 'league.json').read_text())['rosters'].values() for p in r if p.get('born')]
old = json.loads((DATA / 'photos.json').read_text()) if (DATA / 'photos.json').exists() else {}
players = [p for p in players if p['id'] not in old]
found = {}
def pages(titles):
    r = q(titles='|'.join(titles), redirects=1, prop='pageimages|extracts', exintro=1, explaintext=1, exlimit=20, piprop='name')
    back = {t: t for t in titles}
    for k in ('normalized', 'redirects'):
        for x in r.get(k, []):
            for a, b in back.items():
                if b == x['from']: back[a] = x['to']
    P = {x['title']: x for x in r.get('pages', [])}
    return {a: P.get(b, {}) for a, b in back.items()}
def tryname(group):
    for i in range(0, len(group), 20):
        g = group[i:i + 20]; r = pages(list({n for _, n in g}))
        for p, n in g:
            x = r.get(n, {})
            if ok(x, p) and x.get('pageimage'): found[p['id']] = x['pageimage']
tryname([(p, p['name']) for p in players])
tryname([(p, p['name'] + ' (cestista)') for p in players if p['id'] not in found])
print(len(found), 'trovati per nome', flush=True)
left = [p for p in players if p['id'] not in found]
for p in left:   # nomi scritti in modo diverso
    if time.time() > FINE: print('tempo scaduto', flush=True); break
    s = [x['title'] for x in q(list='search', srsearch=f"{p['name']} cestista {p['born'][:4]}", srlimit=2).get('search', [])]
    if s: tryname([(p, t) for t in s])
files = sorted({f.replace('_', ' ') for f in found.values()}); info = {}
for i in range(0, len(files), 40):
    r = q(titles='|'.join('File:' + f for f in files[i:i + 40]), prop='imageinfo', iiprop='url|extmetadata', iiurlwidth=330, iiextmetadatafilter='LicenseShortName|Artist|LicenseUrl')
    for x in r.get('pages', []):
        if x.get('imageinfo'): info[x['title'].split(':', 1)[1]] = x['imageinfo'][0]
clean = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', '', s))).strip()[:120]
out = {}
for pid, f in found.items():
    x = info.get(f.replace('_', ' '))
    if not x: continue
    m = x.get('extmetadata', {}); lic = m.get('LicenseShortName', {}).get('value', '')
    if not FREE.match(lic): continue
    out[pid] = {'src': x['thumburl'], 'author': clean(m.get('Artist', {}).get('value', '')) or 'autore non indicato', 'license': lic, 'page': x['descriptionurl']}
# Copia locale, così l'app non dipende da altri siti e funziona anche offline.
(DATA / 'foto').mkdir(exist_ok=True)
for pid, x in out.items():
    f = DATA / 'foto' / f'{pid}.jpg'
    if not f.exists():
        for _ in range(4):
            try:
                time.sleep(.6); b = urllib.request.urlopen(urllib.request.Request(x['src'], headers={'User-Agent': 'Acanestro/1.0 (personal non-commercial app) python-urllib'}), timeout=25).read()
                f.write_bytes(b); break
            except urllib.error.HTTPError as e:
                print(pid, e.code, flush=True); time.sleep(int(e.headers.get('retry-after') or 8) + 2)
            except (urllib.error.URLError, TimeoutError): time.sleep(5)
    if f.exists(): x['local'] = f'data/foto/{pid}.jpg'
out = {**old, **{k: v for k, v in out.items() if v.get('local')}}
(DATA / 'photos.json').write_text(json.dumps(out, ensure_ascii=False, indent=0))
print(len(out), 'foto in totale; cercati ora', len(players), 'giocatori')
