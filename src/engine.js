// =====================================================================
// Spielmotor – rein datengetrieben (DB aus data/db.json), ohne Oberfläche.
// Läuft im Browser (global Engine) und in Node (module.exports) für Tests.
// Alles Veränderliche steckt im Spielstand S (inkl. Zufallszustand),
// damit ein Spielstand exakt reproduzierbar ist.
// =====================================================================
const Engine = (() => {
  const VERSION = 5;

  // ---------- Zufall (mulberry32, Zustand in S.seed) ----------
  function rnd(S) {
    let t = (S.seed = (S.seed + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const gauss = S => { let u = 0, v = 0; while (!u) u = rnd(S); while (!v) v = rnd(S); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  function poisson(S, l) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= rnd(S); } while (p > L && k < 15); return k - 1; }
  function shuffle(S, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(S) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---------- Datenbank-Hilfen ----------
  const club = (DB, id) => DB._club[id];
  const comp = (DB, id) => DB._comp[id];
  const leaguesOf = DB => DB._leagues;
  function index(DB) {
    if (DB._club) return DB;
    DB._club = Object.fromEntries(DB.clubs.concat(DB.intl || [], DB.guests || []).map(c => [c.id, c]));
    DB._comp = Object.fromEntries(DB.comps.map(c => [c.id, c]));
    DB._leagues = DB.comps.filter(c => c.type === 'league').sort((a, b) => a.level - b.level || DB.comps.indexOf(a) - DB.comps.indexOf(b));
    // Regionen: Landesverband -> Liste von Ligen (je Spielklasse eine); ältere Datenbanken hatten nur eine Liga je Verband
    DB.regions = Object.fromEntries(Object.entries(DB.regions || {}).map(([k, v]) => [k, [].concat(v)]));
    DB.overrides = DB.overrides || {};
    DB._round = Object.fromEntries((DB.rounds || []).map(r => [r.id, r]));
    return DB;
  }
  const seasonLabel = y => `${y}/${String(y + 1).slice(2)}`;
  const DEFAULT_BASE = { 1: 78, 2: 66, 3: 58, 4: 45, 5: 38, 6: 32 };
  function levelOf(DB, S, id) { for (const l of leaguesOf(DB)) if (S.leagues[l.id].includes(id)) return l.level; return 99; }
  function leagueIdOf(DB, S, id) { for (const l of leaguesOf(DB)) if (S.leagues[l.id].includes(id)) return l.id; return null; }

  // Zielliga für einen Absteiger aus Liga l: feste Zielliga, sonst die einzige Liga eine Klasse tiefer,
  // sonst die regionale Liga laut „Regionen“ (Landesverband des Vereins). null = kein Abstieg möglich.
  function downTarget(DB, S, l, id) {
    if (l.downTo && S.leagues[l.downTo]) return l.downTo;
    const lower = leaguesOf(DB).filter(x => x.level === l.level + 1);
    if (lower.length === 1) return lower[0].id;
    if (lower.length > 1) {
      const ok = x => x && S.leagues[x] && comp(DB, x).level === l.level + 1;
      const back = S.lastIn && S.lastIn[id] && S.lastIn[id][l.level + 1];
      if (ok(back)) return back;                                               // zurück in die Liga, in der er zuletzt auf dieser Ebene spielte
      if (ok(DB.overrides[id])) return DB.overrides[id];                       // Ausnahme für einzelne Vereine
      const r = (DB.regions[club(DB, id).lv] || []).find(ok); if (r) return r; // nach Landesverband
      return lower.slice().sort((a, b) => S.leagues[a.id].length - S.leagues[b.id].length)[0].id; // sonst die kleinste
    }
    return null;
  }
  const canRelegate = (DB, S, l) => !!(l.downTo && S.leagues[l.downTo]) || leaguesOf(DB).some(x => x.level === l.level + 1);
  // Reserven: mindestens eine Klasse unter der ersten Mannschaft; ist die erste Mannschaft in Klasse 3 oder tiefer, mindestens zwei
  // DFB: Reserven von Drittligisten höchstens Oberliga (zwei Klassen tiefer), sonst mindestens eine Klasse unter der ersten Mannschaft
  function minLevelReserve(parentLevel) { return parentLevel + (parentLevel === 3 ? 2 : 1); }
  function mayPlay(DB, S, id, leagueId, parentLevel) {
    const c = club(DB, id), T = comp(DB, leagueId);
    if (!c.reserveOf) return true;
    if (!T.reserves) return false;
    const p = parentLevel ?? levelOf(DB, S, c.reserveOf);
    return T.level >= minLevelReserve(p);
  }

  // ---------- Neues Spiel ----------
  function newGame(DB, seed, opts = {}) {
    index(DB);
    const keys = Object.keys(DB.seasons).sort(), startKey = keys[keys.length - 1], year = +startKey.slice(0, 4);
    const S = { v: VERSION, seed: (seed ?? Date.now()) | 0, year, start: year, leagues: {}, str: {}, pot: {}, base: {}, hist: [] };
    for (const L of leaguesOf(DB)) S.leagues[L.id] = (DB.seasons[startKey][L.id] || []).slice();
    S.lastIn = {}; for (const L of leaguesOf(DB)) for (const id of S.leagues[L.id]) S.lastIn[id] = { [L.level]: L.id };
    // Klassenbasis aus den Datenbank-Stärken (Mittelwert je Spielklasse)
    const sum = {}; for (const L of leaguesOf(DB)) for (const id of S.leagues[L.id]) { const v = +club(DB, id).strength; if (v > 0) (sum[L.level] = sum[L.level] || []).push(v); }
    for (const L of leaguesOf(DB)) S.base[L.level] = sum[L.level] ? sum[L.level].reduce((a, b) => a + b, 0) / sum[L.level].length : DEFAULT_BASE[L.level] ?? 40;
    for (const L of leaguesOf(DB)) for (const id of S.leagues[L.id]) {
      const v = +club(DB, id).strength;
      S.str[id] = Math.round((v > 0 ? v : S.base[L.level] + gauss(S) * 4) * 10) / 10;
      S.pot[id] = S.str[id]; // langfristiges Vereinspotenzial – zieht die Stärke über Jahre zurück
    }
    for (const c of DB.intl || []) { S.str[c.id] = +c.strength || 60; S.pot[c.id] = S.str[c.id]; }
    for (const c of DB.guests || []) S.str[c.id] = +c.strength || 32; // Pokal-Gäste (Amateurvereine ohne Datenbank-Eintrag)
    startSeason(DB, S);
    if (opts.real !== false) applyReal(DB, S, startKey);
    return S;
  }

  // ---------- Echter Stand: echte Ergebnisse übernehmen, Rest des Spielplans passend planen, bis zum Stichtag vorspulen ----------
  // Sucht für die übrigen Spieltage je eine vollständige Paarung (Backtracking mit Neustarts).
  function factorize(S, teams, rounds, allowed, pickHome) {
    const T = teams.slice(); if (T.length % 2) T.push(null);
    for (let attempt = 0; attempt < 300; attempt++) {
      const used = new Set(), out = []; let budget = 20000, ok = true;
      for (let r = 0; r < rounds && ok; r++) {
        const free = new Set(shuffle(S, T)), md = [];
        const dfs = () => { if (--budget < 0) return false; if (!free.size) return true;
          let best = null, opts = null;
          for (const a of free) { const o = [...free].filter(b => b !== a && (a === null || b === null || (!used.has(pairKey(a, b)) && allowed(a, b, r)))); if (!opts || o.length < opts.length) { best = a; opts = o; } if (!o.length) return false; }
          for (const b of shuffle(S, opts)) { free.delete(best); free.delete(b); md.push([best, b]); if (dfs()) return true; md.pop(); free.add(best); free.add(b); }
          return false; };
        if (!dfs()) { ok = false; break; }
        md.forEach(([a, b]) => { if (a !== null && b !== null) used.add(pairKey(a, b)); });
        out.push(md.filter(([a, b]) => a !== null && b !== null).map(([a, b]) => pickHome(a, b)));
      }
      if (ok) return out;
    }
    return null;
  }
  const pairKey = (a, b) => a < b ? a + '|' + b : b + '|' + a;
  function completeSchedule(S, teams, games, nMd) {
    const half = nMd / 2, fix = Array.from({ length: nMd }, () => []);
    games.forEach(g => fix[g[0] - 1].push([g[2], g[3]]));
    const k = Math.max(0, ...games.map(g => g[0]));
    const homeCnt = Object.fromEntries(teams.map(t => [t, 0])); games.forEach(g => homeCnt[g[2]]++);
    const has = new Set(games.map(g => g[2] + '>' + g[3]));
    const pickHome = (a, b) => { const ab = !has.has(a + '>' + b), ba = !has.has(b + '>' + a); let h = ab && ba ? (homeCnt[a] <= homeCnt[b] ? a : b) : ab ? a : b; const x = h === a ? [a, b] : [b, a]; homeCnt[x[0]]++; has.add(x[0] + '>' + x[1]); return x; };
    // Rückrunde = gespiegelte Hinrunde, solange eingetragene Rückrundenspiele dazu passen
    const mirrorOk = games.every(g => g[0] <= half || games.some(x => x[0] === g[0] - half && x[2] === g[3] && x[3] === g[2]));
    if (k <= half || (mirrorOk && new Set(games.filter(g => g[0] <= half).map(g => g[0])).size === half)) {
      if (k > half) { for (let j = 0; j < half; j++) fix[half + j] = fix[j].map(([h, a]) => [a, h]); return fix; }
      // Hinrunde vervollständigen: nur Paarungen, die es in der Hinrunde noch nicht gab
      const met = new Set(); fix.slice(0, k).forEach(md => md.forEach(([a, b]) => met.add(pairKey(a, b))));
      const rest = factorize(S, teams, half - k, (a, b) => !met.has(pairKey(a, b)), pickHome);
      if (!rest) return null;
      rest.forEach((md, i) => { fix[k + i] = md; });
      // Rückrunde = gespiegelte Hinrunde
      for (let j = 0; j < half; j++) fix[half + j] = fix[j].map(([h, a]) => [a, h]);
      return fix;
    }
    // Schon in der Rückrunde: übrige (gerichtete) Paarungen auf die restlichen Spieltage verteilen
    const all = []; teams.forEach(a => teams.forEach(b => { if (a !== b && !has.has(a + '>' + b)) all.push(a + '>' + b); }));
    const need = new Set(all);
    const rest = factorize(S, teams, nMd - k, (a, b) => need.has(a + '>' + b) || need.has(b + '>' + a), (a, b) => need.has(a + '>' + b) ? [a, b] : [b, a]);
    if (!rest) return null;
    rest.forEach((md, i) => { fix[k + i] = md; });
    return fix;
  }
  function applyReal(DB, S, key) {
    const R = (DB.real || {})[key]; if (!R) return;
    const target = {};
    for (const [lg, games] of Object.entries(R)) {
      if (!S.leagues[lg]) continue;
      const nMd = S.fix[lg].length, fix = completeSchedule(S, S.leagues[lg], games, nMd);
      if (!fix) continue; // passt nicht -> Liga wird normal simuliert
      S.fix[lg] = fix; S.res[lg] = fix.map(md => md.map(() => null));
      // Datum je Spieltag (frühestes eingetragenes), für den Saisonablauf
      const dd = Array(nMd).fill(null); games.forEach(g => { if (!/^\d{2}\.\d{2}\.\d{4}$/.test(g[1] || '')) return; const j = g[0] - 1, k = v => v.split('.').reverse().join('');
        if (!dd[j] || k(g[1]) < k(dd[j])) dd[j] = g[1]; });
      if (dd.some(Boolean)) (S.mdDate = S.mdDate || {})[lg] = dd;
      const last = Math.max(0, ...games.filter(g => g[4] != null && g[5] != null).map(g => g[0]));
      // ohne Tore: bis zum Stichtag (oder als verlegt markiert) = verlegtes Spiel, danach = echte Ansetzung, die normal gespielt wird
      games.forEach(g => { const i = fix[g[0] - 1].findIndex(([h, a]) => h === g[2] && a === g[3]); if (i < 0) return;
        if (g[4] != null && g[5] != null) S.res[lg][g[0] - 1][i] = { h: g[2], a: g[3], gh: g[4], ga: g[5], real: 1 };
        else if (g[0] <= last || /verleg|abgesag|ausgefall|nachhol/i.test(g[6] || '')) (S.hold = S.hold || {})[lg + '|' + (g[0] - 1) + '|' + i] = g[6] || 'verlegt'; });
      if (!last) continue;
      target[lg] = last;
    }
    applyRealCup(DB, S, key); applyRealEuro(DB, S, key);
    S.tl = buildTimeline(DB, S);
    if (!Object.keys(target).length) return;
    // Stichtag: das letzte Zeitleisten-Ereignis, das einen echten Spieltag enthält
    let stop = -1; S.tl.forEach((e, i) => { if (e.k === 'md' && Object.entries(target).some(([lg, j]) => e.mds[lg] === j)) stop = Math.max(stop, i); });
    S.catchup = true;
    while (S.pos <= stop) step(DB, S);
    S.catchup = false; S.lastEvent = null; S.realUntil = Object.fromEntries(Object.entries(target).map(([lg, j]) => [lg, j])); S.realKey = key;
  }

  // Echter DFB-Pokal: komplett eingetragene Runden übernehmen, Ansetzungen ohne Ergebnis als feste Paarungen
  function applyRealCup(DB, S, key) {
    const G = (DB.realCup || {})[key], cup = S.cup; if (!G || !cup) return;
    const size = { R1: 32, R2: 16, AF: 8, VF: 4, HF: 2, F: 1 };
    let last = null;
    for (const r of CUP_ROUNDS) {
      const g = G.filter(x => x[0] === r); if (!g.length) break;
      const done = g.filter(x => x[4] != null && x[5] != null);
      if (done.length === size[r]) {
        cup.rounds[r] = done.map(x => { const m = { h: x[2], a: x[3], gh: x[4], ga: x[5], real: 1 }; if (x[6]) m.et = 1; if (x[7] != null && x[8] != null && x[4] === x[5]) { m.pen = 1; m.ph = x[7]; m.pa = x[8]; } if (r === 'F') m.neutral = 1; return m; });
        last = r;
        if (r === 'R1') { cup.teams = g.flatMap(x => [x[2], x[3]]); cup.bye = []; cup.lp = Object.fromEntries(cup.teams.filter(id => levelOf(DB, S, id) > 2).map(id => [id, club(DB, id).lv || 'Amateurverein'])); }
      } else { (cup.plan = cup.plan || {})[r] = g.map(x => [x[2], x[3]]); break; }
    }
    if (last) { cup.alive = cup.rounds[last].map(winner); if (last === 'F') cup.winner = cup.alive[0]; S.realCup = last; }
  }
  // Echter Europapokal: echte Paarungen/Ergebnisse der Ligaphase; fehlende Spieltage passend ergänzen (keine Gegner doppelt, möglichst nicht aus demselben Land)
  function applyRealEuro(DB, S, key) {
    const R = (DB.realEuro || {})[key]; if (!R || !S.euro) return;
    for (const [c, games] of Object.entries(R)) {
      const E = S.euro[c]; if (!E) continue;
      const nMd = E.fix.length, fix = Array.from({ length: nMd }, () => []);
      games.forEach(g => { if (g[0] >= 1 && g[0] <= nMd) fix[g[0] - 1].push([g[2], g[3]]); });
      const met = new Set(games.map(g => pairKey(g[2], g[3]))), home = Object.fromEntries(E.teams.map(t => [t, 0])); games.forEach(g => home[g[2]]++);
      const pickHome = (a, b) => { const x = home[a] <= home[b] ? [a, b] : [b, a]; home[x[0]]++; return x; };
      let ok = true;
      for (let j = 0; j < nMd && ok; j++) {
        const busy = new Set(fix[j].flat()), free = E.teams.filter(t => !busy.has(t)); if (!free.length) continue;
        let add = null;
        for (const strict of [true, false]) { add = factorize(S, free, 1, (a, b) => !met.has(pairKey(a, b)) && (!strict || countryOf(DB, a) !== countryOf(DB, b)), pickHome); if (add) break; }
        if (!add) { ok = false; break; }
        add[0].forEach(([a, b]) => { met.add(pairKey(a, b)); fix[j].push([a, b]); });
      }
      if (!ok) continue; // passt nicht -> Ligaphase bleibt ausgelost und simuliert
      E.fix = fix; E.res = fix.map(md => md.map(() => null));
      games.forEach(g => { if (g[4] == null || g[5] == null) return; const i = fix[g[0] - 1].findIndex(([h, a]) => h === g[2] && a === g[3]); if (i >= 0) E.res[g[0] - 1][i] = { h: g[2], a: g[3], gh: g[4], ga: g[5], real: 1 }; });
      E.realMd = Math.max(0, ...games.filter(g => g[4] != null).map(g => g[0]));
    }
  }

  // ---------- Spielplan ----------
  function roundRobin(S, teams) {
    const t = shuffle(S, teams); if (t.length % 2) t.push(null); // ungerade: spielfrei
    const n = t.length, rounds = [];
    for (let r = 0; r < n - 1; r++) {
      const md = [];
      for (let i = 0; i < n / 2; i++) { const a = t[i], b = t[n - 1 - i]; if (a && b) md.push(r % 2 === 0 ? [a, b] : [b, a]); }
      rounds.push(md);
      t.splice(1, 0, t.pop());
    }
    return rounds.concat(rounds.map(md => md.map(([h, a]) => [a, h])));
  }
  function buildTimeline(DB, S) {
    const L = leaguesOf(DB), len = l => S.fix[l.id].length;
    let G = Math.max(...L.map(len)); // Anzahl Schritte der Saison
    const tl = [], cupAt = { 1: 'R1', 9: 'R2', 16: 'AF', 24: 'VF', 30: 'HF' };
    // Ligen mit echten Spieltagsdaten: im Wochenraster (Fr–Do) nach Datum einordnen (Saison bis ca. Mitte Mai)
    const place = {};
    let stepOfDay = d => { const a = Date.UTC(S.year, 7, 1) / 864e5, b = Date.UTC(S.year + 1, 4, 20) / 864e5; return 1 + Math.round((d - a) / (b - a) * (G - 1)); };
    if (S.mdDate) {
      const day = d => { const [dd, mm, yy] = d.split('.').map(Number); return Date.UTC(yy, mm - 1, dd) / 864e5; };
      const all = Object.values(S.mdDate).flatMap(a => a.filter(Boolean).map(day));
      let t0 = Math.min(...all); t0 -= ((new Date(t0 * 864e5).getUTCDay() + 2) % 7); // auf den Freitag davor
      const t1 = Math.max(Date.UTC(S.year + 1, 4, 16) / 864e5, Math.max(...all) + 7);
      G = Math.max(G, Math.floor((t1 - t0) / 7) + 1);
      stepOfDay = d => 1 + Math.floor((d - t0) / 7);
      for (const [lg, dates] of Object.entries(S.mdDate)) {
        const n = S.fix[lg] ? S.fix[lg].length : 0; if (!n) continue;
        const x = Array.from({ length: n }, (_, j) => dates[j] ? 1 + Math.floor((day(dates[j]) - t0) / 7) : null);
        // ohne Datum: gleichmäßig zwischen den Nachbarn mit Datum (bzw. dem Saisonende) verteilen
        for (let j = 0; j < n; j++) if (x[j] == null) {
          let a = j - 1; while (a >= 0 && x[a] == null) a--; let b = j + 1; while (b < n && x[b] == null) b++;
          const xa = a >= 0 ? x[a] : 0;
          x[j] = b < n ? xa + (x[b] - xa) * (j - a) / (b - a) : xa + (G - xa) * (j - a) / (n - 1 - a || 1);
        }
        const at = []; for (let j = 0; j < n; j++) at[j] = Math.min(G - (n - 1 - j), Math.max(Math.round(x[j]), j ? at[j - 1] + 1 : 1));
        place[lg] = at;
      }
    }
    // Europapokal: Termine ins Raster, je Wettbewerb streng nacheinander
    const euroAt = {}, lastStep = {};
    for (const x of euroDates(DB, S)) { const st = Math.min(G, Math.max(lastStep[x.c] + 1 || 1, stepOfDay(x.day))); lastStep[x.c] = st; const { day, ...it } = x; (euroAt[st] = euroAt[st] || []).push(it); }
    for (let step = 1; step <= G; step++) {
      const scaled = Math.round(step * 38 / G);
      if (S.cup && cupAt[scaled] && !tl.some(e => e.k === 'cup' && e.r === cupAt[scaled])) tl.push({ k: 'cup', r: cupAt[scaled] });
      const mds = {};
      for (const l of L) { const n = len(l), at = place[l.id]; for (let j = 1; j <= n; j++) if ((at ? at[j - 1] : Math.round(j * G / n)) === step) mds[l.id] = j; }
      if (Object.keys(mds).length) tl.push({ k: 'md', step, mds });
      if (euroAt[step]) tl.push({ k: 'euro', step, items: euroAt[step] });
    }
    // was über das Saisonende hinausgeht (Finale nach dem letzten Schritt), kommt vor die Relegation
    Object.keys(euroAt).filter(st => +st > G).sort((a, b) => a - b).forEach(st => tl.push({ k: 'euro', step: +st, items: euroAt[st] }));
    tl.push({ k: 'rel' });
    if (S.cup) tl.push({ k: 'cup', r: 'F' });
    tl.push({ k: 'end' });
    return tl;
  }
  function startSeason(DB, S) {
    S.fix = {}; S.res = {}; S.mdDate = null;
    for (const l of leaguesOf(DB)) { S.fix[l.id] = roundRobin(S, S.leagues[l.id]); S.res[l.id] = S.fix[l.id].map(md => md.map(() => null)); }
    S.cup = setupCup(DB, S); S.rel = null; S.euro = setupEuro(DB, S);
    S.tl = buildTimeline(DB, S); S.pos = 0; S.lastEvent = null;
  }

  // ---------- Spiel ----------
  function expGoals(sh, sa, home) { const d = (sh - sa) / 24; return Math.min(4.2, Math.max(0.15, (home ? 1.45 : 1.12) * Math.exp(d * (home ? 1 : -1)))); }
  function playMatch(S, h, a, opts = {}) {
    const sh = S.str[h] ?? 45, sa = S.str[a] ?? 45, n = !!opts.neutral;
    const lh = n ? expGoals(sh, sa, true) * 0.88 : expGoals(sh, sa, true);
    const la = n ? expGoals(sa, sh, true) * 0.88 : expGoals(sh, sa, false);
    return { h, a, gh: poisson(S, lh), ga: poisson(S, la) };
  }
  function shootout(S, m) {
    const p = (S.str[m.h] - S.str[m.a]) / 400; let ph = 0, pa = 0;
    for (let i = 0; i < 5; i++) { if (rnd(S) < 0.76 + p) ph++; if (rnd(S) < 0.76 - p) pa++; }
    while (ph === pa) { if (rnd(S) < 0.75) ph++; if (rnd(S) < 0.75) pa++; }
    m.pen = 1; m.ph = ph; m.pa = pa;
  }
  function decide(S, m) { // Unentschieden im K.-o.-Spiel: Verlängerung, dann Elfmeterschießen
    if (m.gh !== m.ga) return m;
    const sh = S.str[m.h], sa = S.str[m.a];
    m.et = 1; m.gh += poisson(S, expGoals(sh, sa, true) / 3); m.ga += poisson(S, expGoals(sh, sa, false) / 3);
    if (m.gh === m.ga) shootout(S, m);
    return m;
  }
  const winner = m => m.pen ? (m.ph > m.pa ? m.h : m.a) : (m.gh > m.ga ? m.h : m.a);
  // Hin- und Rückspiel; Rückspiel bei b. Bei Gleichstand im Rückspiel Verlängerung/Elfmeter.
  function twoLegs(S, a, b) { return secondLeg(S, playMatch(S, a, b), a, b); }
  function secondLeg(S, m1, a, b) {
    const m2 = playMatch(S, b, a);
    const ga = m1.gh + m2.ga, gb = m1.ga + m2.gh;
    let w = ga > gb ? a : gb > ga ? b : null;
    if (!w) { m2.et = 1; const sh = S.str[b], sa = S.str[a]; const x = poisson(S, expGoals(sh, sa, true) / 3), y = poisson(S, expGoals(sh, sa, false) / 3); m2.gh += x; m2.ga += y;
      if (x > y) w = b; else if (y > x) w = a; else { shootout(S, m2); w = m2.ph > m2.pa ? b : a; } }
    return { legs: [m1, m2], winner: w };
  }

  // ---------- Tabelle ----------
  function table(DB, S, lg) {
    const T = {}; const win = comp(DB, lg).win || 3;
    for (const id of S.leagues[lg]) T[id] = { id, sp: 0, s: 0, u: 0, n: 0, tf: 0, tg: 0, p: 0, form: [] };
    S.res[lg].forEach(md => md.forEach(r => { if (!r) return;
      const H = T[r.h], A = T[r.a]; H.sp++; A.sp++; H.tf += r.gh; H.tg += r.ga; A.tf += r.ga; A.tg += r.gh;
      if (r.gh > r.ga) { H.s++; A.n++; H.p += win; H.form.push('S'); A.form.push('N'); }
      else if (r.gh < r.ga) { A.s++; H.n++; A.p += win; H.form.push('N'); A.form.push('S'); }
      else { H.u++; A.u++; H.p++; A.p++; H.form.push('U'); A.form.push('U'); } }));
    return Object.values(T).sort((x, y) => y.p - x.p || (y.tf - y.tg) - (x.tf - x.tg) || y.tf - x.tf || x.id.localeCompare(y.id));
  }

  // ---------- DFB-Pokal ----------
  const CUP_ROUNDS = ['R1', 'R2', 'AF', 'VF', 'HF', 'F'];
  const CUP_NAMES = { R1: '1. Runde', R2: '2. Runde', AF: 'Achtelfinale', VF: 'Viertelfinale', HF: 'Halbfinale', F: 'Finale' };
  const EXTRA_LV = ['Bayern', 'Niedersachsen', 'Westfalen']; // Landesverbände mit zwei Startplätzen
  function prevRank(DB, S, id) { // Rang im Vorjahr (Klasse*100+Platz), sonst nach Stärke
    const prev = S.hist.length ? S.hist[S.hist.length - 1].tables : null;
    if (prev) for (const [lg, rows] of Object.entries(prev)) { const i = rows.findIndex(r => r[0] === id); if (i >= 0) return comp(DB, lg).level * 100 + i; }
    return levelOf(DB, S, id) * 100 + (100 - (S.str[id] || 0));
  }
  function setupCup(DB, S) {
    const C = DB.comps.find(c => c.type === 'cup'); if (!C) return null;
    const slots = C.size || 64;
    const ok = id => !club(DB, id).reserveOf; // zweite Mannschaften sind nicht startberechtigt
    const byLevel = lv => leaguesOf(DB).filter(l => l.level === lv).flatMap(l => S.leagues[l.id]).filter(ok);
    // 1.+2. Klasse fest, dazu die besten 4 der 3. Klasse; der Rest über die (simulierten) Landespokale
    let teams = byLevel(1).concat(byLevel(2));
    const third = byLevel(3).sort((a, b) => prevRank(DB, S, a) - prevRank(DB, S, b));
    teams = teams.concat(third.slice(0, 4));
    const pool = leaguesOf(DB).filter(l => l.level >= 3).flatMap(l => S.leagues[l.id]).filter(ok).filter(id => !teams.includes(id));
    const lvs = [...new Set(DB.clubs.map(c => c.lv).filter(Boolean))].filter(lv => lv !== 'Ausland').sort();
    const quota = lvs.concat(EXTRA_LV.filter(x => lvs.includes(x)));
    const draw = cands => { const w = cands.map(id => Math.pow(Math.max(1, (S.str[id] || 40) - 25), 2)), t = w.reduce((a, b) => a + b, 0); let x = rnd(S) * t; for (let i = 0; i < cands.length; i++) { x -= w[i]; if (x <= 0) return cands[i]; } return cands[cands.length - 1]; };
    const lp = {}; // Landespokalsieger
    for (const lv of quota) { if (teams.length >= slots) break; const c = pool.filter(id => club(DB, id).lv === lv && !teams.includes(id)); if (!c.length) continue; const w = draw(c); teams.push(w); lp[w] = lv; }
    while (teams.length < slots) { const c = pool.filter(id => !teams.includes(id)); if (!c.length) break; const w = draw(c); teams.push(w); lp[w] = club(DB, w).lv; }
    // Freilose, falls weniger Teilnehmer als Startplätze: die Bestplatzierten
    const sorted = teams.slice().sort((a, b) => prevRank(DB, S, a) - prevRank(DB, S, b));
    const byes = Math.max(0, slots - teams.length), bye = sorted.slice(0, byes);
    return { id: C.id, name: C.name, teams, lp, bye, alive: sorted.slice(byes), rounds: {}, winner: null };
  }
  function playCupRound(DB, S, r) {
    const cup = S.cup; if (!cup || cup.rounds[r]) return;
    let pool = shuffle(S, r === 'R1' ? cup.alive.slice() : cup.alive.concat(r === 'R2' ? cup.bye : []));
    const plan = (cup.plan && cup.plan[r] || []).filter(([h, a]) => pool.includes(h) && pool.includes(a));
    if (plan.length) { const fixed = plan.flat(); pool = fixed.concat(pool.filter(x => !fixed.includes(x))); }
    const ms = [];
    for (let i = 0; i + 1 < pool.length; i += 2) {
      let h = pool[i], a = pool[i + 1];
      if (r !== 'F' && i >= plan.length * 2 && levelOf(DB, S, a) > levelOf(DB, S, h)) [h, a] = [a, h]; // Klassentieferer hat Heimrecht (außer bei echten Ansetzungen)
      const m = decide(S, playMatch(S, h, a, { neutral: r === 'F' }));
      if (r === 'F') m.neutral = 1;
      ms.push(m);
    }
    const free = pool.length % 2 ? [pool[pool.length - 1]] : [];
    cup.rounds[r] = ms; cup.alive = ms.map(winner).concat(free);
    if (r === 'F') cup.winner = cup.alive[0];
  }

  // ---------- Europapokal (Champions League, Europa League, Conference League) ----------
  // Ligaphase: alle Teams in einer Tabelle, Gegner nach Töpfen ausgelost; danach Play-offs (Platz 9–24),
  // Achtelfinale (Platz 1–8 gegen die Play-off-Sieger), Viertel-, Halbfinale (je Hin- und Rückspiel), Finale auf neutralem Platz.
  const EURO_ROUNDS = ['PO', 'AF', 'VF', 'HF', 'F'];
  const EURO_NAMES = { LP: 'Ligaphase', PO: 'Play-offs', AF: 'Achtelfinale', VF: 'Viertelfinale', HF: 'Halbfinale', F: 'Finale' };
  // ungefährer Kalender (Tag.Monat), Spiele unter der Woche
  const EURO_CAL = {
    CL: { LP: ['16.09', '30.09', '21.10', '04.11', '25.11', '09.12', '20.01', '27.01'], PO: ['17.02', '24.02'], AF: ['10.03', '17.03'], VF: ['07.04', '14.04'], HF: ['28.04', '05.05'], F: ['29.05'] },
    EL: { LP: ['24.09', '01.10', '22.10', '05.11', '26.11', '10.12', '21.01', '28.01'], PO: ['19.02', '26.02'], AF: ['12.03', '19.03'], VF: ['09.04', '16.04'], HF: ['30.04', '07.05'], F: ['19.05'] },
    ECL: { LP: ['01.10', '22.10', '05.11', '26.11', '10.12', '17.12'], PO: ['19.02', '26.02'], AF: ['12.03', '19.03'], VF: ['09.04', '16.04'], HF: ['30.04', '07.05'], F: ['26.05'] },
  };
  const countryOf = (DB, id) => club(DB, id).country || 'Deutschland';
  const euroComps = DB => (DB.euro && DB.euro.comps) || [];
  // Wer spielt diese Saison mit? Aus der Datenbank (echte Saison) oder über die Startplätze + Auslosung der ausländischen Vereine
  function euroQuota(DB) { // Plätze je Land und Wettbewerb aus der ersten Saison mit Teilnehmerliste
    if (DB._quota) return DB._quota;
    const key = Object.keys(DB.euro.part || {}).sort()[0], q = {};
    if (key) for (const [c, list] of Object.entries(DB.euro.part[key])) for (const [id] of list) { const x = club(DB, id); if (x && x.intl) { q[x.country] = q[x.country] || {}; q[x.country][c] = (q[x.country][c] || 0) + 1; } }
    return (DB._quota = q);
  }
  function euroParticipants(DB, S) {
    const key = seasonLabel(S.year), given = DB.euro.part && DB.euro.part[key];
    if (given) return Object.fromEntries(euroComps(DB).map(C => [C.id, (given[C.id] || []).map(([id, pot]) => ({ id, pot }))]));
    const out = Object.fromEntries(euroComps(DB).map(C => [C.id, []])), taken = new Set();
    const put = (c, id) => { if (out[c] && id && !taken.has(id) && club(DB, id)) { out[c].push({ id }); taken.add(id); } };
    const prev = S.hist[S.hist.length - 1], ids = euroComps(DB).map(c => c.id);
    // Titelverteidiger: CL- und EL-Sieger in die CL, Conference-League-Sieger in die EL
    if (prev && prev.euro) { put(ids[0], prev.euro[ids[0]] && prev.euro[ids[0]].w); put(ids[0], prev.euro[ids[1]] && prev.euro[ids[1]].w); put(ids[1], prev.euro[ids[2]] && prev.euro[ids[2]].w); }
    // deutsche Startplätze: Bundesliga-Plätze der Vorsaison, DFB-Pokalsieger (ist er schon dabei, rückt der Nächste der Tabelle nach)
    const top = leaguesOf(DB).find(l => l.level === 1), bl = prev && top && prev.tables[top.id] ? prev.tables[top.id].map(r => r[0]) : [];
    const slots = (DB.euro.slots || []).slice().sort((a, b) => ids.indexOf(a.comp) - ids.indexOf(b.comp) || (a.who === 'cup') - (b.who === 'cup') || (a.place || 0) - (b.place || 0));
    let ptr = 0; const nextBl = () => { while (ptr < bl.length && taken.has(bl[ptr])) ptr++; return bl[ptr++]; };
    for (const x of slots) {
      if (x.who === 'cup' && prev && prev.cup && !taken.has(prev.cup) && !club(DB, prev.cup).reserveOf) put(x.comp, prev.cup);
      else if (bl.length) put(x.comp, nextBl());
    }
    // ausländische Vereine: Länderkontingente wie in der ersten echten Saison; innerhalb eines Landes nach aktueller Stärke (mit etwas Zufall)
    const q = euroQuota(DB), k = {}; for (const c of DB.intl || []) k[c.id] = S.str[c.id] + gauss(S) * 3;
    const byCty = {}; for (const c of DB.intl || []) if (!taken.has(c.id)) (byCty[c.country] = byCty[c.country] || []).push(c.id);
    const spare = [];
    for (const [cty, list] of Object.entries(byCty)) {
      list.sort((a, b) => k[b] - k[a]);
      for (const c of ids) { let n = ((q[cty] || {})[c] || 0) - out[c].filter(x => countryOf(DB, x.id) === cty).length; while (n-- > 0 && list.length) put(c, list.shift()); }
      spare.push(...list);
    }
    // Größen angleichen: zu viele -> der Schwächste rutscht eine Stufe tiefer; zu wenige -> der Stärkste von unten bzw. aus dem Rest rückt auf
    const fi = id => !!club(DB, id).intl;
    ids.forEach((c, i) => {
      const C = euroComps(DB)[i];
      while (out[c].length > C.teams) { const w = out[c].filter(x => fi(x.id)).sort((a, b) => k[a.id] - k[b.id])[0]; if (!w) break; out[c] = out[c].filter(x => x !== w); taken.delete(w.id); if (ids[i + 1]) put(ids[i + 1], w.id); else spare.push(w.id); }
      while (out[c].length < C.teams) {
        const below = ids.slice(i + 1).flatMap(d => out[d].filter(x => fi(x.id)).map(x => ({ d, x }))).concat(spare.filter(id => !taken.has(id)).map(id => ({ d: null, x: { id } })));
        if (!below.length) break; below.sort((a, b) => k[b.x.id] - k[a.x.id]); const b = below[0];
        if (b.d) { out[b.d] = out[b.d].filter(x => x !== b.x); taken.delete(b.x.id); }
        put(c, b.x.id);
      }
    });
    return out;
  }
  // Auslosung der Ligaphase: je Topf k Gegner (CL/EL 4 Töpfe × 2, ECL 6 Töpfe × 1), keine Gegner aus demselben Land,
  // Aufteilung auf Spieltage (jedes Team genau ein Spiel je Spieltag), Heim/Auswärts ausgeglichen
  function drawLeaguePhase(DB, S, pots, games) {
    const k = Math.max(1, Math.round(games / pots.length)), all = pots.flat();
    const keyOf = (a, b) => a < b ? a + '|' + b : b + '|' + a;
    for (let attempt = 0; attempt < 400; attempt++) {
      const used = new Set(), edges = []; let ok = true;
      const add = (a, b) => { const q = keyOf(a, b); if (a === b || used.has(q)) return false; used.add(q); edges.push([a, b]); return true; };
      const clash = (a, b) => used.has(keyOf(a, b)) || a === b ? 99 : countryOf(DB, a) === countryOf(DB, b) && attempt < 300 ? 1 : 0;
      for (const P of pots) {
        if (k >= 2) { // Ring durch den Topf: jedes Team 2 Gegner aus dem eigenen Topf
          let best = null, bs = 1e9; for (let t = 0; t < 40 && bs; t++) { const o = shuffle(S, P); let sc = 0; for (let i = 0; i < o.length; i++) sc += clash(o[i], o[(i + 1) % o.length]) ; if (sc < bs) { bs = sc; best = o; } }
          for (let i = 0; i < best.length; i++) ok = add(best[i], best[(i + 1) % best.length]) && ok;
        } else { // je ein Gegner aus dem eigenen Topf
          let best = null, bs = 1e9; for (let t = 0; t < 40 && bs; t++) { const o = shuffle(S, P); let sc = o.length % 2 ? 99 : 0; for (let i = 0; i + 1 < o.length; i += 2) sc += clash(o[i], o[i + 1]); if (sc < bs) { bs = sc; best = o; } }
          for (let i = 0; i + 1 < best.length; i += 2) ok = add(best[i], best[i + 1]) && ok; if (best.length % 2) ok = false;
        }
      }
      for (let p = 0; p < pots.length && ok; p++) for (let q = p + 1; q < pots.length && ok; q++) for (let t = 0; t < k && ok; t++) {
        let best = null, bs = 1e9; for (let u = 0; u < 60 && bs; u++) { const o = shuffle(S, pots[q]); let sc = 0; pots[p].forEach((a, i) => { sc += clash(a, o[i]); }); if (sc < bs) { bs = sc; best = o; } }
        pots[p].forEach((a, i) => { ok = add(a, best[i]) && ok; });
      }
      if (!ok) continue;
      const rounds = splitRounds(S, all, edges, games); if (!rounds) continue;
      // Heim/Auswärts: Euler-Orientierung – jedes Team gleich viele Heim- wie Auswärtsspiele
      const adj = {}; all.forEach(id => adj[id] = []); edges.forEach((e, i) => { adj[e[0]].push(i); adj[e[1]].push(i); });
      const dir = {}, done = new Set();
      for (const v0 of all) for (;;) { const i0 = adj[v0].find(i => !done.has(i)); if (i0 === undefined) break; let v = v0, i = i0;
        while (i !== undefined) { done.add(i); const [a, b] = edges[i], w = a === v ? b : a; dir[keyOf(a, b)] = [v, w]; v = w; i = adj[v].find(j => !done.has(j)); } }
      return rounds.map(r => r.map(([a, b]) => dir[keyOf(a, b)]));
    }
    return null;
  }
  function splitRounds(S, teams, edges, nr) { // Kanten in nr perfekte Paarungen zerlegen (Backtracking, Neustarts)
    for (let restart = 0; restart < 60; restart++) {
      const left = new Set(edges.map((e, i) => i)), rounds = [];
      for (let r = 0; r < nr; r++) {
        const inc = {}; teams.forEach(t => inc[t] = []); for (const i of left) { inc[edges[i][0]].push(i); inc[edges[i][1]].push(i); }
        let budget = 4000; const free = new Set(teams), pick = [];
        const go = () => { if (!free.size) return true; if (--budget < 0) return false;
          let v = null, opts = null; for (const t of free) { const o = inc[t].filter(i => free.has(edges[i][0]) && free.has(edges[i][1])); if (!opts || o.length < opts.length) { v = t; opts = o; if (o.length < 2) break; } }
          for (const i of shuffle(S, opts)) { const [a, b] = edges[i]; free.delete(a); free.delete(b); pick.push(i); if (go()) return true; pick.pop(); free.add(a); free.add(b); }
          return false; };
        if (!go()) break;
        pick.forEach(i => left.delete(i)); rounds.push(pick.map(i => edges[i]));
      }
      if (rounds.length === nr) return rounds;
    }
    return null;
  }
  function setupEuro(DB, S) {
    if (!euroComps(DB).length) return null;
    const P = euroParticipants(DB, S), E = {};
    for (const C of euroComps(DB)) {
      const list = P[C.id] || []; if (list.length < 4) continue;
      let nP = Math.max(...list.map(x => x.pot || 0));
      if (!nP || list.some(x => !x.pot) || list.length % nP) { // Töpfe nach Stärke bilden
        nP = C.games % 4 === 0 ? 4 : C.games; if (list.length % nP) nP = 4;
        const per = list.length / nP; list.sort((a, b) => S.str[b.id] - S.str[a.id]).forEach((x, i) => x.pot = Math.floor(i / per) + 1);
      }
      const pots = Array.from({ length: nP }, (_, i) => list.filter(x => x.pot === i + 1).map(x => x.id));
      const fix = drawLeaguePhase(DB, S, pots, C.games) || roundRobin(S, list.map(x => x.id)).slice(0, C.games);
      E[C.id] = { id: C.id, name: C.name, teams: list.map(x => x.id), pot: Object.fromEntries(list.map(x => [x.id, x.pot])), fix, res: fix.map(md => md.map(() => null)), ko: {}, winner: null };
    }
    return E;
  }
  function euroTable(DB, S, c) {
    const E = S.euro[c], T = {};
    for (const id of E.teams) T[id] = { id, sp: 0, s: 0, u: 0, n: 0, tf: 0, tg: 0, p: 0, form: [] };
    E.res.forEach(md => md.forEach(r => { if (!r) return; const H = T[r.h], A = T[r.a]; H.sp++; A.sp++; H.tf += r.gh; H.tg += r.ga; A.tf += r.ga; A.tg += r.gh;
      if (r.gh > r.ga) { H.s++; A.n++; H.p += 3; } else if (r.gh < r.ga) { A.s++; H.n++; A.p += 3; } else { H.u++; A.u++; H.p++; A.p++; } }));
    return Object.values(T).sort((x, y) => y.p - x.p || (y.tf - y.tg) - (x.tf - x.tg) || y.tf - x.tf || y.s - x.s || S.str[y.id] - S.str[x.id]);
  }
  // eine Runde/Hälfte spielen: LP mit Spieltag, K.-o.-Runden mit leg 1/2
  function playEuro(DB, S, it) {
    const C = euroComps(DB).find(x => x.id === it.c), E = S.euro && S.euro[it.c]; if (!E) return;
    if (it.r === 'LP') { for (let d = 0; d < it.md; d++) E.fix[d].forEach(([h, a], i) => { if (!E.res[d][i]) E.res[d][i] = playMatch(S, h, a); }); return; }
    if (!E.ko[it.r]) { // Auslosung / Paarungen
      const tab = euroTable(DB, S, it.c).map(r => r.id), rank = id => tab.indexOf(id), dir = C.direct || 8, a0 = (C.poFrom || 9) - 1, a1 = (C.poTo || 24);
      const pair = (x, y) => rank(x) < rank(y) ? { a: y, b: x } : { a: x, b: y }; // Rückspiel beim Besserplatzierten
      let ties = [];
      if (it.r === 'PO') { const po = tab.slice(a0, a1); for (let i = 0; i < po.length / 2; i++) ties.push(pair(po[i], po[po.length - 1 - i])); }
      else if (it.r === 'AF') { const po = E.ko.PO || [], seeds = tab.slice(0, dir), order = [1, 8, 4, 5, 2, 7, 3, 6].filter(x => x <= dir);
        ties = order.map(s => { const t = po[dir - s]; return pair(seeds[s - 1], t ? t.winner : tab[a1 + s]); }); }
      else { const prev = E.ko[EURO_ROUNDS[EURO_ROUNDS.indexOf(it.r) - 1]] || []; for (let i = 0; i + 1 < prev.length; i += 2) ties.push(pair(prev[i].winner, prev[i + 1].winner)); }
      E.ko[it.r] = ties;
    }
    const ties = E.ko[it.r];
    if (it.r === 'F') { ties.forEach(t => { if (t.winner) return; const m = decide(S, playMatch(S, t.b, t.a, { neutral: C.neutral !== false })); m.neutral = 1; t.legs = [m]; t.winner = winner(m); }); E.winner = ties[0] && ties[0].winner; return; }
    if (it.leg === 1) ties.forEach(t => { if (!t.legs) t.legs = [playMatch(S, t.a, t.b)]; });
    else ties.forEach(t => { if (t.winner) return; if (!t.legs) t.legs = [playMatch(S, t.a, t.b)]; const x = secondLeg(S, t.legs[0], t.a, t.b); t.legs = x.legs; t.winner = x.winner; });
  }
  // Termine der Europapokal-Runden (Tag im Saisonjahr) – je Wettbewerb in zeitlicher Reihenfolge
  function euroDates(DB, S) {
    const out = [];
    for (const C of euroComps(DB)) {
      if (!S.euro || !S.euro[C.id]) continue;
      const cal = EURO_CAL[C.id] || EURO_CAL.CL, lp = cal.LP.length === C.games ? cal.LP : Array.from({ length: C.games }, (_, j) => EURO_CAL.CL.LP[Math.round(j * 7 / Math.max(1, C.games - 1))]);
      const day = dm => { const [d, m] = dm.split('.').map(Number); return Date.UTC(m >= 7 ? S.year : S.year + 1, m - 1, d) / 864e5; };
      lp.forEach((dm, j) => out.push({ c: C.id, r: 'LP', md: j + 1, day: day(dm) }));
      for (const r of EURO_ROUNDS) (cal[r] || EURO_CAL.CL[r]).forEach((dm, i) => out.push(r === 'F' ? { c: C.id, r, day: day(dm) } : { c: C.id, r, leg: i + 1, day: day(dm) }));
    }
    return out;
  }

  // ---------- Auf- und Abstieg planen ----------
  // Ergebnis: Liste von Wechseln {id, from, to, why} + Entscheidungsspiele (Relegation / Aufstiegsspiele)
  function rotationLeague(DB, S) {
    const rot = DB.comps.filter(c => c.type === 'league' && c.promo === 'Rotation');
    if (!rot.length) return null;
    const s = Math.max(0, rot.findIndex(c => c.rotStart));
    return rot[(s + (S.year - S.start)) % rot.length].id;
  }
  function planMoves(DB, S) {
    const L = leaguesOf(DB), tabs = Object.fromEntries(L.map(l => [l.id, table(DB, S, l.id)])), moves = [], ties = [];
    const firstEligible = (rows, target, skip = []) => rows.map(r => r.id).filter(id => !skip.includes(id) && mayPlay(DB, S, id, target)).slice();
    // 1) Klassische Ligen mit Auf-/Abstiegsplätzen
    for (const l of L) {
      const rows = tabs[l.id];
      if (l.down && canRelegate(DB, S, l)) rows.slice(rows.length - l.down).forEach(r => { const to = downTarget(DB, S, l, r.id); if (to) moves.push({ id: r.id, from: l.id, to, why: 'Abstieg' }); });
      if (l.up && l.upTo && S.leagues[l.upTo] && !l.promo) {
        const el = firstEligible(rows, l.upTo);
        el.slice(0, l.up).forEach(id => moves.push({ id, from: l.id, to: l.upTo, why: 'Aufstieg' }));
        const upper = comp(DB, l.upTo);
        if (l.relUp && upper.relDown && el[l.up]) ties.push({ kind: 'rel', upper: upper.id, lower: l.id, hi: tabs[upper.id][upper.relDown - 1].id, lo: el[l.up] });
      }
    }
    // 2) Aufstieg über „Meister“/„Vizemeister“: direkt, Rotation (wechselnder Direktaufsteiger + Aufstiegsspiele) oder Aufstiegsrunde
    const rotNow = rotationLeague(DB, S), rotPO = {}, rnd = {};
    L.filter(l => (l.promo || l.promo2) && l.upTo && S.leagues[l.upTo]).forEach(l => {
      const el = firstEligible(tabs[l.id], l.upTo);
      [[l.promo, el[0], 'Meister'], [l.promo2, el[1], 'Vizemeister']].forEach(([p, id, rank]) => {
        if (!p || !id) return;
        if (p === 'direkt' || (p === 'Rotation' && l.id === rotNow)) moves.push({ id, from: l.id, to: l.upTo, why: `Aufstieg (${rank})` });
        else if (p === 'Rotation') (rotPO[l.upTo] = rotPO[l.upTo] || []).push({ lg: l.id, id });
        else (rnd[p] = rnd[p] || []).push({ lg: l.id, id, rank });
      });
    });
    for (const [target, list] of Object.entries(rotPO)) {
      if (list.length === 2) ties.push({ kind: 'po', upper: target, la: list[0].lg, lb: list[1].lg, a: list[0].id, b: list[1].id });
      else list.forEach(x => moves.push({ id: x.id, from: x.lg, to: target, why: 'Aufstieg (Meister)' }));
    }
    for (const [rid, part] of Object.entries(rnd)) {
      const R = DB._round[rid] || { id: rid, target: comp(DB, part[0].lg).upTo, up: 1, mode: '' };
      if (part.length <= (R.up || 1)) part.forEach(x => moves.push({ id: x.id, from: x.lg, to: R.target, why: 'Aufstieg (Aufstiegsrunde)' }));
      else ties.push({ kind: 'round', round: rid, upper: R.target, up: R.up || 1, mode: R.mode || '', part });
    }
    return { moves, ties, tabs, rotNow };
  }
  // Aufstiegsrunde: jeder gegen jeden (einfach oder mit Rückspiel) oder K.-o. mit Hin- und Rückspiel
  function playRound(DB, S, T) {
    const ids = T.part.map(x => x.id), games = [];
    if (/k\.?-?\s*o/i.test(T.mode) && (ids.length & (ids.length - 1)) === 0) {
      let alive = shuffle(S, ids);
      while (alive.length > T.up) { const next = []; for (let i = 0; i < alive.length; i += 2) { const x = twoLegs(S, alive[i], alive[i + 1]); games.push(...x.legs); next.push(x.winner); } alive = next; }
      T.games = games; T.winners = alive; T.table = null; return;
    }
    const both = /hin/i.test(T.mode), order = shuffle(S, ids);
    for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length; j++) {
      const [h, a] = rnd(S) < 0.5 ? [order[i], order[j]] : [order[j], order[i]];
      games.push(playMatch(S, h, a, { neutral: !both })); if (both) games.push(playMatch(S, a, h));
    }
    const t = Object.fromEntries(ids.map(id => [id, { id, sp: 0, p: 0, tf: 0, tg: 0 }]));
    games.forEach(m => { const H = t[m.h], A = t[m.a]; H.sp++; A.sp++; H.tf += m.gh; H.tg += m.ga; A.tf += m.ga; A.tg += m.gh; if (m.gh > m.ga) H.p += 3; else if (m.ga > m.gh) A.p += 3; else { H.p++; A.p++; } });
    const rows = Object.values(t).sort((x, y) => y.p - x.p || (y.tf - y.tg) - (x.tf - x.tg) || y.tf - x.tf || rnd(S) - 0.5);
    T.games = games; T.table = rows.map(r => [r.id, r.p, r.tf, r.tg]); T.winners = rows.slice(0, T.up).map(r => r.id);
  }
  function playTies(DB, S) {
    const plan = planMoves(DB, S);
    plan.ties.forEach(T => {
      if (T.kind === 'round') return playRound(DB, S, T);
      const x = T.kind === 'rel' ? twoLegs(S, T.lo, T.hi) : twoLegs(S, T.a, T.b);
      T.legs = x.legs; T.winner = x.winner;
    });
    S.rel = plan.ties;
  }

  // wie weit ein Verein im Europapokal kam: LP, PO, AF, VF, HF, F, W (Sieger)
  function euroReached(E, id) {
    if (E.winner === id) return 'W';
    let r = 'LP'; for (const k of EURO_ROUNDS) if ((E.ko[k] || []).some(t => t.a === id || t.b === id)) r = k;
    return r;
  }
  // ---------- Saisonende ----------
  function endSeason(DB, S) {
    const plan = planMoves(DB, S), L = leaguesOf(DB), tabs = plan.tabs, moves = plan.moves.slice();
    (S.rel || []).forEach(T => {
      if (T.kind === 'rel' && T.winner === T.lo) { moves.push({ id: T.lo, from: T.lower, to: T.upper, why: 'Aufstieg (Relegation)' }); moves.push({ id: T.hi, from: T.upper, to: T.lower, why: 'Abstieg (Relegation)' }); }
      if (T.kind === 'po') moves.push({ id: T.winner, from: T.winner === T.a ? T.la : T.lb, to: T.upper, why: 'Aufstieg (Aufstiegsspiele)' });
      if (T.kind === 'round') T.winners.forEach(id => moves.push({ id, from: T.part.find(x => x.id === id).lg, to: T.upper, why: 'Aufstieg (Aufstiegsrunde)' }));
    });
    const next = Object.fromEntries(L.map(l => [l.id, S.leagues[l.id].slice()]));
    const apply = m => { next[m.from] = next[m.from].filter(x => x !== m.id); next[m.to].push(m.id); };
    moves.forEach(apply);
    const lvNext = id => { for (const l of L) if (next[l.id].includes(id)) return l.level; return 99; };
    const posIn = (lg, id) => tabs[lg].findIndex(r => r.id === id);
    // Schritte 3 und 4 wiederholen, bis nichts mehr passiert (ein Zusatzabsteiger kann wieder eine Reserve betreffen)
    for (let pass = 0; pass < 4; pass++) {
      const before = JSON.stringify(next);
      // 3) Zwangsabstieg von Reserven, die zu hoch stehen (z. B. weil die erste Mannschaft abgestiegen ist)
      for (let guard = 0; guard < 5; guard++) {
        let changed = false;
        for (const l of L) for (const id of next[l.id].slice()) {
          const c = club(DB, id); if (!c.reserveOf || mayPlay(DB, S, id, l.id, lvNext(c.reserveOf))) continue;
          const to = downTarget(DB, S, l, id); if (!to) continue; // keine tiefere Liga: Reserve bleibt vorerst
          const m = { id, from: l.id, to, why: 'Zwangsabstieg (Reserve)' }; apply(m); moves.push(m); changed = true;
          // dafür bleibt der bestplatzierte sportliche Absteiger dieser Liga drin
          const spared = moves.filter(x => x.from === l.id && x.why === 'Abstieg' && x.id !== id && !x.undone).sort((a, b) => posIn(l.id, a.id) - posIn(l.id, b.id))[0];
          if (spared) { spared.undone = true; next[spared.to] = next[spared.to].filter(x => x !== spared.id); next[l.id].push(spared.id); }
        }
        if (!changed) break;
      }
      // 4) Feste Ligagrößen absichern (Ligen mit Abstieg): fehlen Vereine, bleiben Absteiger drin; sind es zu viele, steigt der Schlechteste zusätzlich ab
      for (const l of L) {
        if (!l.size || !canRelegate(DB, S, l)) continue;
        while (next[l.id].length < l.size) { const back = moves.filter(x => x.from === l.id && /^Abstieg/.test(x.why) && !x.undone).sort((a, b) => posIn(l.id, a.id) - posIn(l.id, b.id))[0]; if (!back) break; back.undone = true; next[back.to] = next[back.to].filter(x => x !== back.id); next[l.id].push(back.id); }
        // reicht das nicht: Nachrücker aus den zuführenden Ligen (bestplatzierter zulässiger Verein, der nicht schon wechselt)
        while (next[l.id].length < l.size) {
          const cands = L.filter(f => f.upTo === l.id && f.level === l.level + 1).flatMap(f => tabs[f.id].map((r, i) => ({ id: r.id, f: f.id, i })))
            .filter(x => next[x.f].includes(x.id) && mayPlay(DB, S, x.id, l.id, club(DB, x.id).reserveOf ? lvNext(club(DB, x.id).reserveOf) : undefined))
            .sort((a, b) => a.i - b.i || S.str[b.id] - S.str[a.id]);
          if (!cands.length) break;
          const m = { id: cands[0].id, from: cands[0].f, to: l.id, why: 'Aufstieg (Nachrücker)' }; apply(m); moves.push(m);
        }
        while (next[l.id].length > l.size) { const worst = tabs[l.id].map(r => r.id).reverse().find(id => next[l.id].includes(id)) || next[l.id][next[l.id].length - 1]; const to = downTarget(DB, S, l, worst); if (!to) break; const m = { id: worst, from: l.id, to, why: 'Abstieg (Ligagröße)' }; apply(m); moves.push(m); }
      }
      if (JSON.stringify(next) === before) break;
    }
    const done = moves.filter(m => !m.undone);
    const h = { year: S.year, label: seasonLabel(S.year),
      tables: Object.fromEntries(L.map(l => [l.id, tabs[l.id].map(r => [r.id, r.p, r.s, r.u, r.n, r.tf, r.tg])])),
      champ: Object.fromEntries(L.map(l => [l.id, tabs[l.id][0].id])),
      cup: S.cup ? S.cup.winner : null, cupFinal: S.cup && S.cup.rounds.F ? S.cup.rounds.F[0] : null,
      euro: S.euro ? Object.fromEntries(Object.values(S.euro).map(E => { const F = E.ko.F && E.ko.F[0], m = F && F.legs && F.legs[0];
        return [E.id, { w: E.winner, f: m ? [m.h, m.a, m.gh, m.ga, m.et || 0, m.pen ? m.ph + ':' + m.pa : ''] : null,
          t: E.teams.map(id => [id, euroReached(E, id)]) }]; })) : null,
      moves: done.map(m => [m.id, m.from, m.to, m.why]), rotNow: plan.rotNow,
      ties: (S.rel || []).map(T => { const pack = m => [m.h, m.a, m.gh, m.ga, m.et || 0, m.pen ? m.ph + ':' + m.pa : ''];
        return T.kind === 'round' ? { ...T, games: T.games.map(pack) } : { ...T, legs: T.legs.map(pack) }; }) };
    S.hist.push(h);
    // Stärke: Leistung gegenüber Erwartung + Zufall, Auf-/Abstieg, sanfter Zug zu Potenzial und Klasse
    for (const l of L) {
      const rows = tabs[l.id], exp = rows.slice().sort((a, b) => S.str[b.id] - S.str[a.id]).map(r => r.id);
      rows.forEach((r, i) => { S.str[r.id] += 0.25 * (exp.indexOf(r.id) - i) + gauss(S) * 1.6; });
    }
    done.forEach(m => { const up = comp(DB, m.to).level < comp(DB, m.from).level; S.str[m.id] += up ? 1.5 : -1.5; });
    // ausländische Vereine: Zufall und Zug zum Potenzial (sie spielen keine Liga im Spiel)
    for (const c of DB.intl || []) { const id = c.id; S.str[id] += 0.25 * (S.pot[id] - S.str[id]) + gauss(S) * 1.8; S.str[id] = Math.round(Math.min(97, Math.max(20, S.str[id])) * 10) / 10; }
    // Merken, in welcher Liga jeder Verein je Spielklasse zuletzt war (für den Rückweg nach einem Abstieg)
    S.lastIn = S.lastIn || {};
    for (const l of L) for (const id of S.leagues[l.id]) (S.lastIn[id] = S.lastIn[id] || {})[l.level] = l.id;
    S.leagues = next;
    for (const l of L) for (const id of S.leagues[l.id]) {
      const target = 0.4 * (S.base[l.level] ?? DEFAULT_BASE[l.level]) + 0.6 * (S.pot[id] ?? S.base[l.level]);
      S.str[id] += 0.15 * (target - S.str[id]);
      S.str[id] = Math.round(Math.min(97, Math.max(20, S.str[id])) * 10) / 10;
    }
    S.year++;
    startSeason(DB, S);
    return h;
  }

  // ---------- Ablauf ----------
  function step(DB, S) {
    index(DB);
    const e = S.tl[S.pos]; if (!e) return null;
    if (e.k === 'md') {
      for (const [lg, j] of Object.entries(e.mds)) for (let d = 0; d < j; d++) S.fix[lg][d].forEach(([h, a], i) => {
        if (S.res[lg][d][i]) return;
        const k = lg + '|' + d + '|' + i;
        if (S.hold && S.hold[k]) { if (S.catchup) return; delete S.hold[k]; } // verlegtes echtes Spiel: erst nach dem Stichtag nachholen
        S.res[lg][d][i] = playMatch(S, h, a); if (d < j - 1) S.res[lg][d][i].late = 1; // Nachholspiel
      });
    }
    else if (e.k === 'cup') playCupRound(DB, S, e.r);
    else if (e.k === 'euro') e.items.forEach(it => playEuro(DB, S, it));
    else if (e.k === 'rel') playTies(DB, S);
    else if (e.k === 'end') { const h = endSeason(DB, S); S.lastEvent = { k: 'end', h }; return S.lastEvent; }
    S.pos++; S.lastEvent = e; return e;
  }
  function playSeason(DB, S) { const y = S.year; let g = 0; while (S.year === y && g++ < 999) step(DB, S); }
  function nextLabel(S) {
    const e = S.tl[S.pos]; if (!e) return '';
    if (e.k === 'md') { const v = Object.values(e.mds), same = v.every(x => x === v[0]); return same ? `${v[0]}. Spieltag` : `${v[0]}. Spieltag (${Object.keys(e.mds)[0] === 'BL1' ? 'Bundesliga' : Object.keys(e.mds)[0]})`; }
    if (e.k === 'cup') return 'DFB-Pokal: ' + CUP_NAMES[e.r];
    if (e.k === 'euro') { const it = e.items[0], cs = [...new Set(e.items.map(x => x.c))]; return (cs.length === 1 ? ({ CL: 'Champions League', EL: 'Europa League', ECL: 'Conference League' }[cs[0]] || cs[0]) : 'Europapokal') + ': ' + (it.r === 'LP' ? `${it.md}. Spieltag Ligaphase` : EURO_NAMES[it.r] + (it.r === 'F' ? '' : it.leg === 1 ? ' (Hinspiele)' : ' (Rückspiele)')); }
    if (e.k === 'rel') return 'Relegation & Aufstiegsspiele';
    return 'Saisonabschluss';
  }
  function currentMd(DB, S, lg) { let n = 0; S.res[lg].forEach((md, i) => { if (md.some(Boolean)) n = i + 1; }); return n; }

  return { VERSION, euroTable, euroReached, EURO_ROUNDS, EURO_NAMES, index, newGame, startSeason, step, playSeason, table, seasonLabel, leaguesOf, club, comp, levelOf, leagueIdOf, CUP_ROUNDS, CUP_NAMES, winner, nextLabel, currentMd, planMoves, rotationLeague, canRelegate, minLevelReserve };
})();
if (typeof module !== 'undefined') module.exports = Engine;
