# Import: alle Excel-Dateien in imports/ -> data/db.json
# Aufruf: python3 -I tools/import.py [datei.xlsx ...]   (ohne Angabe: alle imports/*.xlsx)
# Erkannte Blätter (Spalten über die Überschriften, Sternchen * werden ignoriert):
#   „Vereine“ (Überschrift in Zeile 2)     -> Vereine (aus allen Dateien zusammengeführt)
#   „Namen & Ereignisse“                   -> Vereinsgeschichte
#   „Wettbewerbe“ (Überschrift in Zeile 1) -> Wettbewerbe
#   „Regionen“                             -> Landesverband -> Liga (für Abstieg in regionale Ligen)
#   „Saison JJJJ-JJ“                       -> Wer spielt in welcher Liga
import sys, json, re, datetime, collections, os, glob, warnings
warnings.filterwarnings('ignore')
import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
files = sys.argv[1:] or sorted(glob.glob(os.path.join(ROOT, 'imports', '*.xlsx')))

def S(v):
    if v is None: return ''
    if isinstance(v, (datetime.date, datetime.datetime)): return v.strftime('%d.%m.%Y')
    if isinstance(v, float) and v.is_integer(): v = int(v)
    return str(v).strip()

def table(ws, head_row):
    rows = list(ws.iter_rows(values_only=True))
    if len(rows) < head_row: return []
    head = [S(h).replace('*', '').strip() for h in rows[head_row - 1]]
    return [{h: S(r[i]) if i < len(r) else '' for i, h in enumerate(head) if h} for r in rows[head_row:] if r and S(r[0])]

def num(x):
    try: return int(x)
    except Exception: return None

errors, notes = [], []
clubs, events, comps, regions, seasons = [], [], {}, {}, collections.defaultdict(dict)
seen_in_season = collections.defaultdict(dict)
CLUB = {'ID': 'id', 'Name im Spiel': 'name', 'Kurzname': 'short', 'Ort': 'city', 'Landesverband': 'lv',
        'Gegründet (Jahr)': 'founded', 'Status': 'status', 'Offizieller Name': 'official', 'Gründungsdatum': 'fdate',
        'Vereinsfarben': 'colors', 'Stadion': 'stadium', 'Aufgelöst (Jahr)': 'dissolved', 'Nachfolger-ID': 'succ',
        'Titel zählen beim Nachfolger': 'titlesToSucc', 'Quelle': 'source', 'Bemerkung': 'note', 'Stärke': 'strength'}
EV = {'Verein-ID': 'id', 'Jahr': 'year', 'Datum': 'date', 'Ereignis': 'event', 'Name ab dann': 'name',
      'Beteiligte IDs': 'involved', 'Ergebnis-ID': 'result', 'Quelle': 'source', 'Bemerkung': 'note'}
COMP = {'ID': 'id', 'Name': 'name', 'Art': 'type', 'Spielklasse': 'level', 'Mannschaften': 'size', 'Direkte Aufsteiger': 'up',
        'Relegation nach oben': 'relUp', 'Direkte Absteiger': 'down', 'Relegation nach unten': 'relDown',
        'Aufstieg in (ID)': 'upTo', 'Abstieg in (ID)': 'downTo', 'Reserven erlaubt?': 'reserves', 'Punkte Sieg': 'win',
        'Meister steigt auf': 'promo', 'Direkt 2026/27': 'rotStart', 'Bemerkung': 'note'}

for f in files:
    fn = os.path.basename(f)
    wb = openpyxl.load_workbook(f, read_only=True, data_only=True)
    for sh in wb.sheetnames:
        ws = wb[sh]
        if sh == 'Vereine':
            rows = list(ws.iter_rows(min_row=1, max_row=2, values_only=True))
            if len(rows) < 2 or S(rows[1][0]).replace('*', '').strip() != 'ID': continue  # Kopie zum Nachschlagen
            for r in table(ws, 2):
                c = {k: r.get(h, '') for h, k in CLUB.items() if r.get(h, '')}
                for k in ('founded', 'dissolved', 'strength'):
                    if k in c: c[k] = num(c[k]) or c[k]
                m = re.search(r'Zweite Mannschaft von\s+([A-Za-z0-9]+)', c.get('note', ''))
                if m: c['reserveOf'] = m.group(1)
                c['_file'] = fn
                clubs.append(c)
        elif sh == 'Namen & Ereignisse':
            for r in table(ws, 2):
                e = {k: r.get(h, '') for h, k in EV.items() if r.get(h, '')}
                if 'year' in e: e['year'] = num(e['year']) or e['year']
                events.append(e)
        elif sh == 'Wettbewerbe':
            for r in table(ws, 1):
                if not re.fullmatch(r'[A-Za-z0-9]+', r.get('ID', '')): continue
                c = {k: r.get(h, '') for h, k in COMP.items() if r.get(h, '') != ''}
                for k in ('level', 'size', 'up', 'relUp', 'down', 'relDown', 'win'):
                    if k in c: c[k] = num(c[k])
                c['type'] = 'cup' if c.get('type', '').lower().startswith('pokal') else 'league'
                c['reserves'] = c.get('reserves', 'nein') == 'ja'
                if 'rotStart' in c: c['rotStart'] = c['rotStart'] == 'ja'
                if c['id'] in comps: errors.append(f"Wettbewerb {c['id']} doppelt ({fn})")
                comps[c['id']] = c
        elif sh == 'Regionen':
            for r in table(ws, 1):
                if r.get('Landesverband') and r.get('Regionalliga'): regions[r['Landesverband']] = r['Regionalliga']
        else:
            m = re.fullmatch(r'Saison (\d{4})-(\d{2})', sh)
            if not m: continue
            key = f'{m.group(1)}/{m.group(2)}'
            for r in ws.iter_rows(min_row=2, values_only=True):
                if not r or not S(r[0]): continue
                cid = S(r[0])
                comp = S(r[2]) if len(r) > 2 else ''
                if cid in seen_in_season[key]: errors.append(f'{key}: {cid} doppelt ({seen_in_season[key][cid]} und {fn})'); continue
                seen_in_season[key][cid] = fn
                if not comp: errors.append(f'{key}: {cid} ohne Liga ({fn})'); continue
                seasons[key].setdefault(comp, []).append(cid)

# ---------- Prüfungen ----------
ids = [c['id'] for c in clubs]
for i, n in collections.Counter(ids).items():
    if n > 1: errors.append(f"Verein-ID doppelt: {i} ({', '.join(c['_file'] for c in clubs if c['id'] == i)})")
idset = set(ids)
for c in clubs:
    if not re.fullmatch(r'[A-Za-z0-9]{1,12}', c['id']): errors.append(f"ID-Format: {c['id']}")
    for k, lab in (('name', 'Name im Spiel'), ('short', 'Kurzname'), ('city', 'Ort'), ('lv', 'Landesverband'), ('status', 'Status')):
        if not c.get(k): errors.append(f"{c['id']}: {lab} fehlt")
    if 'strength' in c and not (isinstance(c['strength'], int) and 1 <= c['strength'] <= 100): errors.append(f"{c['id']}: Stärke {c['strength']} ungültig (1–100)")
    if c.get('succ') and c['succ'] not in idset: errors.append(f"{c['id']}: Nachfolger-ID {c['succ']} unbekannt")
    if c.get('reserveOf') and c['reserveOf'] not in idset: errors.append(f"{c['id']}: Mutterverein {c['reserveOf']} unbekannt")
    c.pop('_file', None)
ev_ok = []
for e in events:
    if e.get('id') in idset: ev_ok.append(e)
    else: errors.append(f"Ereignis: Verein-ID {e.get('id')} unbekannt")
events = ev_ok
for lv, lg in regions.items():
    if lg not in comps: errors.append(f'Regionen: {lv} -> {lg} gibt es nicht')
byid = {c['id']: c for c in clubs}
for key, lgs in seasons.items():
    for comp, members in lgs.items():
        if comp not in comps: errors.append(f'{key}: Wettbewerb {comp} unbekannt'); continue
        C = comps[comp]
        for cid in members:
            if cid not in idset: errors.append(f'{key}: Verein-ID {cid} unbekannt'); continue
            if byid[cid].get('reserveOf') and not C['reserves']: errors.append(f"{key}: Reserve {cid} in {comp} nicht erlaubt")
        if C['type'] == 'league' and len(members) != C.get('size'): errors.append(f"{key}: {comp} hat {len(members)} statt {C.get('size')} Mannschaften")
    for C in comps.values():
        if C['type'] == 'league' and C['id'] not in lgs: notes.append(f"{key}: {C['id']} hat keine Vereine")
rot = [c for c in comps.values() if c.get('promo') == 'Rotation']
if rot and sum(1 for c in rot if c.get('rotStart')) != 1: errors.append('Rotation: bei genau einer Rotations-Liga „Direkt 2026/27 = ja“ nötig')
for c in comps.values():
    for k in ('upTo', 'downTo'):
        if c.get(k) and c[k] not in comps: notes.append(f"{c['id']}: {k}={c[k]} gibt es noch nicht als Liga – Abstieg geht in die regionale Liga laut „Regionen“, sonst entfällt er")

db = {'meta': {'built': datetime.datetime.now().strftime('%d.%m.%Y %H:%M'), 'files': [os.path.basename(f) for f in files]},
      'clubs': clubs, 'events': events, 'comps': list(comps.values()), 'regions': regions, 'seasons': dict(seasons)}
print(f"Dateien: {', '.join(db['meta']['files'])}")
print(f"Vereine {len(clubs)} · Ereignisse {len(events)} · Wettbewerbe {len(comps)} · Regionen {len(regions)} · Saisons {', '.join(f'{k} ({sum(len(v) for v in s.values())})' for k, s in seasons.items())}")
for n in notes: print('Hinweis:', n)
for e in errors: print('FEHLER:', e)
if errors: sys.exit(1)
os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True)
json.dump(db, open(os.path.join(ROOT, 'data', 'db.json'), 'w'), ensure_ascii=False, indent=1)
print('geschrieben: data/db.json')
