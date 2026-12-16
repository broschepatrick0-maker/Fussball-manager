# Import: alle Excel-Dateien in imports/ -> data/db.json
# Aufruf: python3 -I tools/import.py [datei.xlsx ...]   (ohne Angabe: alle imports/*.xlsx)
# Erkannte Blätter (Spalten über die Überschriften, Sternchen * werden ignoriert):
#   „Vereine“ (Überschrift in Zeile 2)     -> Vereine (aus allen Dateien zusammengeführt)
#   „Namen & Ereignisse“                   -> Vereinsgeschichte
#   „Wettbewerbe“ (Überschrift in Zeile 1) -> Wettbewerbe
#   „Regionen“                             -> Landesverband -> Liga (für Abstieg in regionale Ligen)
#   „Saison JJJJ-JJ“                       -> Wer spielt in welcher Liga
#   Europapokal: „Internationale Vereine“, „Wettbewerbe“ (mit Spalte „Teams Ligaphase“), „Startplätze Deutschland“, „Teilnehmer JJJJ-JJ“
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
clubs, events, comps, regions, seasons = [], [], {}, collections.defaultdict(list), collections.defaultdict(dict)
rounds, downs, overrides = {}, {}, {}
real_raw = []   # echte Ergebnisse: (Dateiname, Blatt, Zeilen)
cup_raw = []    # echte DFB-Pokal-Ergebnisse: (Saison, Zeilen)
intl, ecomps, eslots, epart_raw = [], {}, [], {}   # Europapokal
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
        'Meister steigt auf': 'promo', 'Meister': 'promo', 'Vizemeister': 'promo2', 'Direkt 2026/27': 'rotStart', 'Bemerkung': 'note'}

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
                m = re.search(r'Zweite Mannschaft(?:\s*\([^)]*\))?\s+von\s+([A-Za-z0-9]+)', c.get('note', ''))
                if m: c['reserveOf'] = m.group(1)
                c['_file'] = fn
                clubs.append(c)
        elif sh == 'Namen & Ereignisse':
            for r in table(ws, 2):
                e = {k: r.get(h, '') for h, k in EV.items() if r.get(h, '')}
                if 'year' in e: e['year'] = num(e['year']) or e['year']
                events.append(e)
        elif sh == 'Internationale Vereine':
            for r in table(ws, 1):
                c = {'id': r.get('ID', ''), 'official': r.get('Name', ''), 'name': r.get('Name im Spiel', '') or r.get('Name', ''), 'country': r.get('Land', ''),
                     'strength': num(r.get('Stärke')), 'founded': num(r.get('Gründungsjahr')), 'note': r.get('Bemerkung', ''), 'intl': True, '_file': fn}
                intl.append({k: v for k, v in c.items() if v not in ('', None)})
        elif sh == 'Wettbewerbe' and 'Teams Ligaphase' in [S(x) for x in next(ws.iter_rows(max_row=1, values_only=True))]:
            for r in table(ws, 1):
                if not re.fullmatch(r'[A-Za-z0-9]{1,8}', r.get('ID', '')): continue
                ecomps[r['ID']] = {'id': r['ID'], 'name': r.get('Name', r['ID']), 'rank': num(r.get('Rang')) or len(ecomps) + 1, 'teams': num(r.get('Teams Ligaphase')) or 36,
                                   'games': num(r.get('Spiele je Team')) or 8, 'direct': num(r.get('Direkt ins Achtelfinale bis Platz')) or 8,
                                   'poFrom': num(r.get('Play-offs Platz von')) or 9, 'poTo': num(r.get('Play-offs Platz bis')) or 24, 'neutral': r.get('Finale auf neutralem Platz', 'ja') != 'nein'}
        elif sh == 'Startplätze Deutschland':
            for r in table(ws, 1):
                if r.get('Wettbewerb') and r.get('Wer'):
                    eslots.append({'comp': r['Wettbewerb'], 'who': 'cup' if 'Pokal' in r['Wer'] else 'bl', 'place': num(r.get('Bundesliga-Platz')), 'entry': r.get('Einstieg', 'Ligaphase')})
        elif re.fullmatch(r'Teilnehmer (\d{4})-(\d{2})', sh):
            m = re.fullmatch(r'Teilnehmer (\d{4})-(\d{2})', sh)
            epart_raw[f'{m.group(1)}/{m.group(2)}'] = [(r.get('Wettbewerb'), r.get('Verein'), num(r.get('Topf'))) for r in table(ws, 1) if r.get('Verein')]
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
        elif sh.startswith('Regionen'):
            # Landesverband -> Liga (je Spielklasse eine Spalte, z. B. „Regionalliga“ oder „Oberliga“)
            for r in table(ws, 1):
                for k, val in r.items():
                    if k != 'Landesverband' and r.get('Landesverband') and val and re.fullmatch(r'[A-Za-z0-9]+', val): regions[r['Landesverband']].append(val)
        elif sh == 'Aufstiegsrunden':
            for r in table(ws, 1):
                if r.get('Runde'): rounds[r['Runde']] = {'id': r['Runde'], 'target': r.get('Ziel (ID)', ''), 'up': num(r.get('Aufsteiger')) or 1, 'mode': r.get('Modus', 'jeder gegen jeden (einfach)'), 'note': r.get('Bemerkung', '')}
        elif sh == 'Abstieg Regionalligen':
            for r in table(ws, 1):
                lg = r.get('Regionalliga'); n = num(r.get('Absteiger (Richtwert)') or r.get('Absteiger (mindestens)'))
                if lg and n is not None: downs[lg] = n
        elif sh == 'Zuordnung Vereine':
            for r in table(ws, 1):
                cid, lg = r.get('Vereins-ID'), r.get('Oberliga') or r.get('Liga')
                if cid and lg:
                    if cid in overrides and overrides[cid] != lg: errors.append(f'Zuordnung Vereine: {cid} doppelt ({overrides[cid]} / {lg})')
                    overrides[cid] = lg
        elif re.search(r'Stand_(\d{4})-(\d{2})', fn) and sh not in ('Anleitung', 'Tabellen (Kontrolle)'):
            rows = list(ws.iter_rows(values_only=True))
            y = re.search(r'Stand_(\d{4})-(\d{2})', fn)
            if rows and [S(x) for x in rows[0][:4]] == ['Spieltag', 'Datum', 'Heim', 'Gast']:
                real_raw.append((f'{y.group(1)}/{y.group(2)}', sh, rows[1:]))
            elif rows and [S(x) for x in rows[0][:4]] == ['Runde', 'Datum', 'Heim', 'Gast']:
                cup_raw.append((f'{y.group(1)}/{y.group(2)}', rows[1:]))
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
for lv, lgs in regions.items():
    for lg in lgs:
        if lg not in comps: errors.append(f'Regionen: {lv} -> {lg} gibt es nicht')
for lg, n in downs.items():
    if lg not in comps: errors.append(f'Abstieg Regionalligen: {lg} gibt es nicht')
    else: comps[lg]['down'] = n
for cid, lg in overrides.items():
    if cid not in idset: errors.append(f'Zuordnung Vereine: {cid} unbekannt')
    if lg not in comps: errors.append(f'Zuordnung Vereine: {lg} gibt es nicht')
for r in rounds.values():
    if r['target'] not in comps: errors.append(f"Aufstiegsrunde {r['id']}: Ziel {r['target']} unbekannt")
    n = sum(1 for c in comps.values() for k in ('promo', 'promo2') if c.get(k) == r['id'])
    if n < 2: notes.append(f"Aufstiegsrunde {r['id']}: nur {n} Teilnehmer")
for c in comps.values():
    for k in ('promo', 'promo2'):
        v = c.get(k)
        if v and v not in ('direkt', 'Rotation') and v not in rounds: errors.append(f"{c['id']}: {k} = {v} – diese Aufstiegsrunde gibt es nicht")
for c in clubs:
    if c.get('reserveOf') and c['reserveOf'] not in idset: pass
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
        if k == 'downTo' and c.get('type') == 'league' and not any(x.get('level') == (c.get('level') or 0) + 1 for x in comps.values() if x.get('type') == 'league'):
            notes.append(f"{c['id']}: noch keine Liga eine Klasse tiefer – kein Abstieg")

# ---------- Europapokal ----------
euro = None
if intl or ecomps:
    iid = [c['id'] for c in intl]
    for i, n in collections.Counter(iid).items():
        if n > 1: errors.append(f'Internationale Vereine: ID {i} doppelt')
    for c in intl:
        if c['id'] in idset: errors.append(f"Internationale Vereine: ID {c['id']} gibt es schon als deutschen Verein")
        if not re.fullmatch(r'[A-Za-z0-9]{1,12}', c['id']): errors.append(f"Internationale Vereine: ID-Format {c['id']}")
        if not c.get('country') or not c.get('strength'): errors.append(f"Internationale Vereine: {c['id']} ohne Land oder Stärke")
        c.pop('_file', None)
    for x in eslots:
        if x['comp'] not in ecomps: errors.append(f"Startplätze: Wettbewerb {x['comp']} unbekannt")
    nm = {c['official']: c['id'] for c in intl if c.get('official')}; nm.update({c['name']: c['id'] for c in intl})
    de = {c['name']: c['id'] for c in clubs}
    part = {}
    for key, rows in epart_raw.items():
        P, seen = collections.defaultdict(list), set()
        for cmp, name, pot in rows:
            cid = nm.get(name) or de.get(name)
            if cmp not in ecomps: errors.append(f'Teilnehmer {key}: Wettbewerb {cmp} unbekannt'); continue
            if not cid: errors.append(f'Teilnehmer {key}: Verein „{name}“ unbekannt'); continue
            if cid in seen: errors.append(f'Teilnehmer {key}: „{name}“ mehrfach'); continue
            seen.add(cid); P[cmp].append([cid, pot])
        for cmp, C in ecomps.items():
            if len(P[cmp]) != C['teams']: errors.append(f"Teilnehmer {key}: {cmp} hat {len(P[cmp])} statt {C['teams']} Vereine")
        part[key] = dict(P)
    euro = {'comps': sorted(ecomps.values(), key=lambda c: c['rank']), 'slots': eslots, 'part': part}
# ---------- echte Ergebnisse ----------
real = collections.defaultdict(dict)
real_euro = collections.defaultdict(dict)
byname = {c['name']: c['id'] for c in comps.values()}
eunames = {c['name']: c['id'] for c in (euro['comps'] if euro else [])}
for key, sh, rows in real_raw:
    lg, ec = byname.get(sh), eunames.get(sh)
    if not lg and not ec: errors.append(f'Stand {key}: Blatt „{sh}“ passt zu keinem Wettbewerb'); continue
    if ec:
        members = [x[0] for x in (euro['part'].get(key, {}).get(ec, []))]
        ib = {c['id']: c for c in intl}
        nm = {}
        for c in members:
            x = byid.get(c) or ib.get(c)
            nm[x['name']] = c
            if x.get('official'): nm.setdefault(x['official'], c)
    else:
        members = seasons.get(key, {}).get(lg, [])
        nm = {byid[c]['name']: c for c in members}
    out, seen, half, bad = [], set(), [], {}
    for i, r in enumerate(rows, 2):
        if not r or (not S(r[2]) and not S(r[3])): continue
        if not S(r[2]) or not S(r[3]): half.append(num(r[0])); continue  # halb ausgefüllt: noch nicht fertig -> übergehen
        md, h, a = num(r[0]), nm.get(S(r[2])), nm.get(S(r[3]))
        if not h or not a: errors.append(f'Stand {key} {sh} Zeile {i}: Verein „{S(r[2]) if not h else S(r[3])}“ nicht in dieser Liga'); continue
        gh, ga = (num(r[4]) if len(r) > 4 else None), (num(r[5]) if len(r) > 5 else None)
        if (h, a) in seen or (ec and (a, h) in seen): errors.append(f'Stand {key} {sh}: Paarung {S(r[2])} – {S(r[3])} doppelt'); continue
        seen.add((h, a))
        dt = S(r[1]); y0 = int(key[:4])
        if re.fullmatch(r'\d{2}\.\d{2}\.\d{4}', dt or '') and not (f'{y0}0701' <= ''.join(reversed(dt.split('.'))) <= f'{y0 + 1}0630'):
            bad.setdefault(md, set()).add(dt); dt = ''
        out.append([md, dt, h, a, gh, ga, S(r[6]) if len(r) > 6 else ''])
    mdteams = collections.defaultdict(list)
    for x in out: mdteams[x[0]] += [x[2], x[3]]
    for md, t in mdteams.items():
        d = [k for k, v in collections.Counter(t).items() if v > 1]
        if d: errors.append(f"Stand {key} {sh}: {', '.join({**{c['id']: c['name'] for c in clubs}, **{c['id']: c['name'] for c in intl}}.get(x, x) for x in d)} mehrfach am {md}. Spieltag")
    if bad: notes.insert(0, f"Stand {key} {sh}: Datum außerhalb der Saison ignoriert – " + '; '.join(f"{m}. Spieltag ({', '.join(sorted(d))})" for m, d in sorted(bad.items())))
    if half: notes.insert(0, f"Stand {key} {sh}: {len(half)} halb ausgefüllte Zeilen (Spieltag {', '.join(str(x) for x in sorted(set(half)))}) übergangen")
    if out and ec: real_euro[key][ec] = out
    elif out: real[key][lg] = out
# ---------- echte DFB-Pokal-Ergebnisse (Amateurvereine ohne Datenbank-Eintrag werden Pokal-Gäste) ----------
RUNDE = {'1. Runde': 'R1', '2. Runde': 'R2', 'Achtelfinale': 'AF', 'Viertelfinale': 'VF', 'Halbfinale': 'HF', 'Finale': 'F'}
real_cup, guests = collections.defaultdict(list), []
allnm = {c['name']: c['id'] for c in clubs}
for c in clubs: allnm.setdefault(c.get('official', ''), c['id'])
gid = {}
for key, rows in cup_raw:
    seen = set()
    for i, r in enumerate(rows, 2):
        if not r or (not S(r[2]) and not S(r[3])): continue
        rd = RUNDE.get(S(r[0]))
        if not rd: errors.append(f'Stand {key} DFB-Pokal Zeile {i}: Runde „{S(r[0])}“ unbekannt'); continue
        if not S(r[2]) or not S(r[3]): continue
        ids_ = []
        for n in (S(r[2]), S(r[3])):
            if n in allnm: ids_.append(allnm[n]); continue
            if n not in gid:
                gid[n] = 'GAST' + str(len(gid) + 1); guests.append({'id': gid[n], 'name': n, 'guest': True})
            ids_.append(gid[n])
        h, a = ids_
        if (rd, h) in seen or (rd, a) in seen: errors.append(f'Stand {key} DFB-Pokal: {S(r[2])} oder {S(r[3])} doppelt in der {S(r[0])}'); continue
        seen |= {(rd, h), (rd, a)}
        gh, ga, ph, pa = num(r[4]), num(r[5]), num(r[7]) if len(r) > 7 else None, num(r[8]) if len(r) > 8 else None
        if gh is not None and gh == ga and (ph is None or pa is None or ph == pa): errors.append(f'Stand {key} DFB-Pokal Zeile {i}: Unentschieden ohne entschiedenes Elfmeterschießen'); continue
        real_cup[key].append([rd, S(r[1]), h, a, gh, ga, 1 if S(r[6]) == 'ja' else 0, ph, pa])
    if gid:
        import difflib
        def tip(n):
            m = difflib.get_close_matches(n, list(allnm), n=1, cutoff=0.6) or [x for x in allnm if x and (n.lower() in x.lower() or x.lower().endswith(n.lower().split()[-1]))][:1]
            return f"{n} (meintest du „{m[0]}“?)" if m else n
        notes.insert(0, f"Stand {key} DFB-Pokal: {len(gid)} Vereine ohne Datenbank-Eintrag als Pokal-Gäste übernommen: {', '.join(tip(n) for n in gid)}")
db = {'meta': {'built': datetime.datetime.now().strftime('%d.%m.%Y %H:%M'), 'files': [os.path.basename(f) for f in files]},
      'clubs': clubs, 'events': events, 'comps': list(comps.values()), 'regions': dict(regions), 'overrides': overrides, 'rounds': list(rounds.values()), 'seasons': dict(seasons), 'real': dict(real), 'intl': intl, 'euro': euro, 'guests': guests, 'realCup': dict(real_cup), 'realEuro': dict(real_euro)}
print(f"Dateien: {', '.join(db['meta']['files'])}")
for key, lgs in real.items(): print(f"Echter Stand {key}: " + ', '.join(f"{lg} {sum(1 for x in r if x[4] is not None)} Spiele bis Spieltag {max([x[0] for x in r if x[4] is not None] or [0])}" + (f" + {sum(1 for x in r if x[4] is None)} Ansetzungen bis Spieltag {max(x[0] for x in r)}" if any(x[4] is None for x in r) else '') for lg, r in lgs.items()))
print(f"Vereine {len(clubs)} ({sum(1 for c in clubs if c.get('reserveOf'))} Reserven) · Ereignisse {len(events)} · Wettbewerbe {len(comps)} · Regionen {len(regions)} · Aufstiegsrunden {len(rounds)} · Zuordnungen {len(overrides)} · Saisons {', '.join(f'{k} ({sum(len(v) for v in s.values())})' for k, s in seasons.items())}")
for key, g in real_cup.items(): print(f"Echter DFB-Pokal {key}: " + ', '.join(f"{r} {sum(1 for x in g if x[0] == r and x[4] is not None)}/{sum(1 for x in g if x[0] == r)}" for r in ('R1', 'R2', 'AF', 'VF', 'HF', 'F') if any(x[0] == r for x in g)))
for key, lgs in real_euro.items(): print(f"Echter Europapokal {key}: " + ', '.join(f"{c} {sum(1 for x in r if x[4] is not None)} Spiele bis Spieltag {max([x[0] for x in r if x[4] is not None] or [0])}" for c, r in lgs.items()))
if euro: print(f"Europapokal: {len(intl)} internationale Vereine · " + ', '.join(f"{c['id']} ({c['teams']} Teams)" for c in euro['comps']) + f" · Startplätze {len(eslots)} · Teilnehmer {', '.join(euro['part'])}")
if notes: print('Hinweis:', '; '.join(notes[:3]) + (f' (+{len(notes) - 3} weitere)' if len(notes) > 3 else ''))
for e in errors: print('FEHLER:', e)
if errors: sys.exit(1)
os.makedirs(os.path.join(ROOT, 'data'), exist_ok=True)
json.dump(db, open(os.path.join(ROOT, 'data', 'db.json'), 'w'), ensure_ascii=False, indent=1)
print('geschrieben: data/db.json')
