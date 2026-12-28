"""Cerca su Wikipedia in italiano la voce di ogni giocatore e scrive data/wiki.json (id -> indirizzo).
La voce vale solo se parla di un cestista e se coincidono almeno due tra giorno, mese e anno di nascita (a volte una delle fonti ha un refuso)."""
import json, re, time, urllib.error, urllib.parse, urllib.request

MESI = 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split()
ps = [p for r in json.load(open('data/league.json'))['rosters'].values() for p in r]
try: out = json.load(open('data/wiki.json'))
except FileNotFoundError: out = {}


def api(**k):
    u = 'https://it.wikipedia.org/w/api.php?' + urllib.parse.urlencode(dict(k, action='query', format='json', formatversion=2))
    for _ in range(20):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'acanestro-app/1.0'}), timeout=25))['query']
        except urllib.error.HTTPError as e: time.sleep(min(int(e.headers.get('Retry-After') or 10), 120) + 1)
    raise SystemExit('Wikipedia non risponde')


def titoli(p):
    return [f"{p['name']} (cestista {(p.get('born') or '')[:4]})", p['name'] + ' (cestista)', p['name']]


def data(testo):
    g = re.search(r'GiornoMeseNascita\s*=\D*(\d{1,2})\S*\s+(' + '|'.join(MESI) + ')', testo, re.I)
    a = re.search(r'AnnoNascita\s*=\D*(\d{4})', testo)
    return f'{a[1]}-{MESI.index(g[2].lower()) + 1:02d}-{int(g[1]):02d}' if g and a else '--'


def salva():
    ids = {p['id'] for p in ps}
    json.dump({k: v for k, v in sorted(out.items()) if k in ids}, open('data/wiki.json', 'w'), ensure_ascii=False, indent=1)


manca = [p for p in ps if p['id'] not in out]
for i in range(0, len(manca), 16):
    b = manca[i:i + 16]
    q = api(titles='|'.join(t for p in b for t in titoli(p)), redirects=1, prop='revisions', rvprop='content', rvslots='main', rvsection=0)
    al = {x['from']: x['to'] for k in ('normalized', 'redirects') for x in q.get(k, [])}
    pg = {x['title']: x for x in q['pages'] if not x.get('missing')}
    for p in b:
        for t in titoli(p):
            for _ in range(3): t = al.get(t, t)
            x = pg.get(t)
            testo = x['revisions'][0]['slots']['main']['content'] if x else ''
            if 'cestist' not in testo.lower(): continue
            w, l = data(testo).split('-'), (p.get('born') or '0-0-0').split('-')
            if sum(a == b for a, b in zip(w, l)) >= 2: out[p['id']] = 'https://it.wikipedia.org/wiki/' + urllib.parse.quote(t.replace(' ', '_')); break
            print('scartata:', p['name'], p.get('born'), '|', t, '-'.join(w), flush=True)
    salva()
    print(i + len(b), 'di', len(manca), len(out), flush=True)
    time.sleep(2)
print(len(out), 'voci per', len(ps), 'giocatori; senza voce:', ', '.join(p['name'] for p in ps if p['id'] not in out))
