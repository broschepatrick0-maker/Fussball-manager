# Import: Excel-Datenbank -> data/db.json
# Aufruf: python3 -I tools/import.py [Vereine.xlsx] [Wettbewerbe_Saisons.xlsx]
# Standard: imports/Vereine.xlsx und imports/Wettbewerbe_Saisons.xlsx
# Spalten werden über die Überschriften gefunden (Sternchen * werden ignoriert).
import sys, json, re, datetime, collections, os
import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
f_ver = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'imports', 'Vereine.xlsx')
f_ws = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'imports', 'Wettbewerbe_Saisons.xlsx')

def S(v):
    if v is None: return ''
    if isinstance(v, (datetime.date, datetime.datetime)): return v.strftime('%d.%m.%Y')
    if isinstance(v, float) and v.is_integer(): v = int(v)
    return str(v).strip()

def table(ws, head_row):
    rows = list(ws.iter_rows(values_only=True))
    head = [S(h).replace('*', '').strip() for h in rows[head_row - 1]]
    out = []
    for r in rows[head_row:]:
        if not r or not S(r[0]): continue
        out.append({h: S(r[i]) if i < len(r) else '' for i, h in enumerate(head) if h})
    return out

def num(x):
    try: return int(x)
    except Exception: return None

errors, notes = [], []

# ---------- Vereine ----------
wb = openpyxl.load_workbook(f_ver, read_only=True, data_only=True)
ver = table(wb['Vereine'], 2)
MAP = {'ID': 'id', 'Name im Spiel': 'name', 'Kurzname': 'short', 'Ort': 'city', 'Landesverband': 'lv',
       'Gegründet (Jahr)': 'founded', 'Status': 'status', 'Offizieller Name': 'official', 'Gründungsdatum': 'fdate',
       'Vereinsfarben': 'colors', 'Stadion': 'stadium', 'Aufgelöst (Jahr)': 'dissolved', 'Nachfolger-ID': 'succ',
       'Titel zählen beim Nachfolger': 'titlesToSucc', 'Quelle': 'source', 'Bemerkung': 'note', 'Stärke': 'strength'}
clubs = []
for r in ver:
    c = {k: r.get(h, '') for h, k in MAP.items() if r.get(h, '')}
    for k in ('founded', 'dissolved', 'strength'):
        if k in c: c[k] = num(c[k]) or c[k]
    if 'strength' in c and not (isinstance(c['strength'], int) and 1 <= c['strength'] <= 100): errors.append(f"{c['id']}: Stärke {c['strength']} ungültig (1–100)")
    m = re.search(r'Zweite Mannschaft von\s+([A-Za-z0-9]+)', c.get('note', ''))
    if m: c['reserveOf'] = m.group(1)
    clubs.append(c)
ids = [c['id'] for c in clubs]
for i, n in collections.Counter(ids).items():
    if n > 1: errors.append(f'Verein-ID doppelt: {i}')
idset = set(ids)
for c in clubs:
    if not re.fullmatch(r'[A-Za-z0-9]{1,12}', c['id']): errors.append(f"ID-Format: {c['id']}")
    for k, lab in (('name', 'Name im Spiel'), ('short', 'Kurzname'), ('city', 'Ort'), ('lv', 'Landesverband'), ('status', 'Status')):
        if not c.get(k): errors.append(f"{c['id']}: {lab} fehlt")
    if c.get('succ') and c['succ'] not in idset: errors.append(f"{c['id']}: Nachfolger-ID {c['succ']} unbekannt")
    if c.get('reserveOf') and c['reserveOf'] not in idset: errors.append(f"{c['id']}: Mutterverein {c['reserveOf']} unbekannt")
events = []
if 'Namen & Ereignisse' in wb.sheetnames:
    E = {'Verein-ID': 'id', 'Jahr': 'year', 'Datum': 'date', 'Ereignis': 'event', 'Name ab dann': 'name',
         'Beteiligte IDs': 'involved', 'Ergebnis-ID': 'result', 'Quelle': 'source', 'Bemerkung': 'note'}
    for r in table(wb['Namen & Ereignisse'], 2):
        e = {k: r.get(h, '') for h, k in E.items() if r.get(h, '')}
        if 'year' in e: e['year'] = num(e['year']) or e['year']
        if e['id'] not in idset: errors.append(f"Ereignis: Verein-ID {e['id']} unbekannt"); continue
        events.append(e)

# ---------- Wettbewerbe + Saisons ----------
wb2 = openpyxl.load_workbook(f_ws, read_only=True, data_only=True)
CM = {'ID': 'id', 'Name': 'name', 'Art': 'type', 'Spielklasse': 'level', 'Mannschaften': 'size', 'Direkte Aufsteiger': 'up',
      'Relegation nach oben': 'relUp', 'Direkte Absteiger': 'down', 'Relegation nach unten': 'relDown',
      'Aufstieg in (ID)': 'upTo', 'Abstieg in (ID)': 'downTo', 'Reserven erlaubt?': 'reserves', 'Punkte Sieg': 'win', 'Bemerkung': 'note'}
comps = []
for r in table(wb2['Wettbewerbe'], 1):
    c = {k: r.get(h, '') for h, k in CM.items() if r.get(h, '') != ''}
    for k in ('level', 'size', 'up', 'relUp', 'down', 'relDown', 'win'):
        if k in c: c[k] = num(c[k])
    c['type'] = 'cup' if c.get('type', '').lower().startswith('pokal') else 'league'
    c['reserves'] = c.get('reserves', 'nein') == 'ja'
    comps.append(c)
cids = {c['id'] for c in comps}
seasons = {}
for sh in wb2.sheetnames:
    m = re.fullmatch(r'Saison (\d{4})-(\d{2})', sh)
    if not m: continue
    key = f'{m.group(1)}/{m.group(2)}'
    rows = list(wb2[sh].iter_rows(min_row=2, values_only=True))
    lg = collections.defaultdict(list); seen = set()
    for r in rows:
        if not r or not S(r[0]): continue
        cid, comp = S(r[0]), S(r[2])
        if cid not in idset: errors.append(f'{key}: Verein-ID {cid} unbekannt'); continue
        if cid in seen: errors.append(f'{key}: {cid} doppelt'); continue
        seen.add(cid)
        if not comp: errors.append(f'{key}: {cid} ohne Liga'); continue
        if comp not in cids: errors.append(f'{key}: Wettbewerb {comp} unbekannt'); continue
        lg[comp].append(cid)
    for c in comps:
        if c['type'] != 'league': continue
        n = len(lg.get(c['id'], []))
        if n != c.get('size'): errors.append(f"{key}: {c['id']} hat {n} statt {c.get('size')} Mannschaften")
        if not c['reserves']:
            for cid in lg.get(c['id'], []):
                cl = next(x for x in clubs if x['id'] == cid)
                if cl.get('reserveOf'): errors.append(f"{key}: Reserve {cid} in {c['id']} nicht erlaubt")
    seasons[key] = dict(lg)
for c in comps:
    for k in ('upTo', 'downTo'):
        if c.get(k) and c[k] not in cids: notes.append(f"{c['id']}: {k}={c[k]} gibt es noch nicht in der Datenbank – wird übersprungen")

db = {'meta': {'built': datetime.datetime.now().strftime('%d.%m.%Y %H:%M'), 'files': [os.path.basename(f_ver), os.path.basename(f_ws)]},
      'clubs': clubs, 'events': events, 'comps': comps, 'seasons': seasons}
print(f"Vereine {len(clubs)} · Ereignisse {len(events)} · Wettbewerbe {len(comps)} · Saisons {', '.join(f'{k} ({sum(len(v) for v in s.values())})' for k, s in seasons.items())}")
for n in notes: print('Hinweis:', n)
for e in errors: print('FEHLER:', e)
if errors: sys.exit(1)
os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True)
json.dump(db, open(os.path.join(ROOT, 'data', 'db.json'), 'w'), ensure_ascii=False, indent=1)
print('geschrieben: data/db.json')
