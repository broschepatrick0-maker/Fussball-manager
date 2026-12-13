// =====================================================================
// Spielmotor – rein datengetrieben (DB aus data/db.json), ohne Oberfläche.
// Läuft im Browser (global Engine) und in Node (module.exports) für Tests.
// Alles Veränderliche steckt im Spielstand S (inkl. Zufallszustand),
// damit ein Spielstand exakt reproduzierbar ist.
// =====================================================================
const Engine = (() => {
  const VERSION = 1;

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

  // ---------- Hilfen auf der Datenbank ----------
  const club = (DB, id) => DB._club[id];
  const comp = (DB, id) => DB._comp[id];
  const leaguesOf = DB => DB.comps.filter(c => c.type === 'league').sort((a, b) => a.level - b.level);
  function index(DB) {
    if (DB._club) return DB;
    DB._club = Object.fromEntries(DB.clubs.map(c => [c.id, c]));
    DB._comp = Object.fromEntries(DB.comps.map(c => [c.id, c]));
    return DB;
  }
  const seasonLabel = y => `${y}/${String(y + 1).slice(2)}`;
  const BASE = { 1: 78, 2: 68, 3: 60, 4: 54, 5: 49 }; // Grundstärke je Spielklasse

  // ---------- Neues Spiel ----------
  function newGame(DB, seed) {
    index(DB);
    const keys = Object.keys(DB.seasons).sort();
    const startKey = keys[keys.length - 1];
    const year = +startKey.slice(0, 4);
    const S = { v: VERSION, seed: (seed ?? Date.now()) | 0, year, start: year, leagues: {}, str: {}, pot: {}, hist: [], log: [] };
    for (const L of leaguesOf(DB)) S.leagues[L.id] = (DB.seasons[startKey][L.id] || []).slice();
    for (const L of leaguesOf(DB)) for (const id of S.leagues[L.id]) {
      const c = club(DB, id);
      // Startstärke: Optional aus der Datenbank (Spalte „Stärke“), sonst Klassenbasis + Zufall
      const given = +c.strength;
      S.str[id] = Math.round((given > 0 ? given : BASE[L.level] + gauss(S) * 5 - (c.reserveOf ? 3 : 0)) * 10) / 10;
      S.pot[id] = S.str[id]; // langfristiges Vereinspotenzial (Größe, Umfeld) – zieht die Stärke über Jahre zurück
    }
    startSeason(DB, S);
    return S;
  }

  // ---------- Spielplan (Rundenturnier, Hin- und Rückrunde) ----------
  function roundRobin(S, teams) {
    const t = shuffle(S, teams); if (t.length % 2) t.push(null);
    const n = t.length, rounds = [];
    for (let r = 0; r < n - 1; r++) {
      const md = [];
      for (let i = 0; i < n / 2; i++) {
        const a = t[i], b = t[n - 1 - i];
        if (a && b) md.push(r % 2 === 0 ? [a, b] : [b, a]);
      }
      rounds.push(md);
      t.splice(1, 0, t.pop()); // Kreisverfahren: erstes Team fix, Rest rotiert
    }
    return rounds.concat(rounds.map(md => md.map(([h, a]) => [a, h])));
  }

  // Zeitleiste einer Saison: Spieltage aller Ligen auf gemeinsame "Schritte" verteilt, Pokalrunden dazwischen
  function buildTimeline(DB, S) {
    const L = leaguesOf(DB), maxMd = Math.max(...L.map(l => (S.leagues[l.id].length - 1) * 2));
    const tl = [];
    const cupAt = { 1: 'R1', 9: 'R2', 16: 'AF', 24: 'VF', 30: 'HF' };
    for (let step = 1; step <= maxMd; step++) {
      const scaled = Math.round(step * 38 / maxMd);
      if (cupAt[scaled] && S.cup && !tl.some(e => e.k === 'cup' && e.r === cupAt[scaled])) tl.push({ k: 'cup', r: cupAt[scaled] });
      const mds = {};
      for (const l of L) {
        const n = (S.leagues[l.id].length - 1) * 2;
        // Spieltag j der Liga liegt bei Schritt round(j*maxMd/n)
        for (let j = 1; j <= n; j++) if (Math.round(j * maxMd / n) === step) mds[l.id] = j;
      }
      if (Object.keys(mds).length) tl.push({ k: 'md', step, mds });
    }
    tl.push({ k: 'rel' });
    if (S.cup) tl.push({ k: 'cup', r: 'F' });
    tl.push({ k: 'end' });
    return tl;
  }

  function startSeason(DB, S) {
    S.fix = {}; S.res = {};
    for (const l of leaguesOf(DB)) { S.fix[l.id] = roundRobin(S, S.leagues[l.id]); S.res[l.id] = S.fix[l.id].map(md => md.map(() => null)); }
    S.cup = setupCup(DB, S);
    S.rel = null;
    S.tl = buildTimeline(DB, S); S.pos = 0;
    S.lastEvent = null;
  }

  // ---------- Spiel ----------
  function expGoals(sh, sa, home) { const d = (sh - sa) / 20; return Math.max(0.15, (home ? 1.45 : 1.12) * Math.exp(d * (home ? 1 : -1))); }
  function playMatch(S, h, a, opts = {}) {
    const sh = S.str[h] ?? 55, sa = S.str[a] ?? 55, n = !!opts.neutral;
    const lh = n ? expGoals(sh, sa, true) * 0.88 : expGoals(sh, sa, true);
    const la = n ? expGoals(sa, sh, true) * 0.88 : expGoals(sh, sa, false);
    return { h, a, gh: poisson(S, lh), ga: poisson(S, la) };
  }
  // K.-o.-Entscheidung nach Unentschieden: Verlängerung, dann Elfmeterschießen
  function decide(S, m) {
    if (m.gh !== m.ga) return m;
    const sh = S.str[m.h], sa = S.str[m.a];
    m.et = 1; m.gh += poisson(S, expGoals(sh, sa, true) / 3); m.ga += poisson(S, expGoals(sh, sa, false) / 3);
    if (m.gh === m.ga) { m.pen = 1; const p = 0.5 + (sh - sa) / 400; let ph = 0, pa = 0; for (let i = 0; i < 5; i++) { if (rnd(S) < 0.76 + (p - 0.5) / 4) ph++; if (rnd(S) < 0.76 - (p - 0.5) / 4) pa++; }
      while (ph === pa) { if (rnd(S) < 0.75) ph++; if (rnd(S) < 0.75) pa++; } m.ph = ph; m.pa = pa; }
    return m;
  }
  const winner = m => m.pen ? (m.ph > m.pa ? m.h : m.a) : (m.gh > m.ga ? m.h : m.a);

  // ---------- Tabelle ----------
  function table(DB, S, lg, upto) {
    const T = {}; const win = comp(DB, lg).win || 3;
    for (const id of S.leagues[lg]) T[id] = { id, sp: 0, s: 0, u: 0, n: 0, tf: 0, tg: 0, p: 0, form: [] };
    S.res[lg].forEach((md, i) => { if (upto != null && i >= upto) return; md.forEach(r => { if (!r) return;
      const H = T[r.h], A = T[r.a]; H.sp++; A.sp++; H.tf += r.gh; H.tg += r.ga; A.tf += r.ga; A.tg += r.gh;
      if (r.gh > r.ga) { H.s++; A.n++; H.p += win; H.form.push('S'); A.form.push('N'); }
      else if (r.gh < r.ga) { A.s++; H.n++; A.p += win; H.form.push('N'); A.form.push('S'); }
      else { H.u++; A.u++; H.p++; A.p++; H.form.push('U'); A.form.push('U'); } }); });
    return Object.values(T).sort((x, y) => y.p - x.p || (y.tf - y.tg) - (x.tf - x.tg) || y.tf - x.tf || x.id.localeCompare(y.id));
  }

  // ---------- DFB-Pokal ----------
  const CUP_ROUNDS = ['R1', 'R2', 'AF', 'VF', 'HF', 'F'];
  const CUP_NAMES = { R1: '1. Runde', R2: '2. Runde', AF: 'Achtelfinale', VF: 'Viertelfinale', HF: 'Halbfinale', F: 'Finale' };
  function levelOf(DB, S, id) { for (const l of leaguesOf(DB)) if (S.leagues[l.id].includes(id)) return l.level; return 9; }
  function setupCup(DB, S) {
    const C = DB.comps.find(c => c.type === 'cup'); if (!C) return null;
    // Teilnehmer: alle Ligamannschaften ohne zweite Mannschaften (die sind im DFB-Pokal nicht startberechtigt)
    const teams = leaguesOf(DB).flatMap(l => S.leagues[l.id]).filter(id => !club(DB, id).reserveOf);
    const slots = C.size || 64, byes = Math.max(0, slots - teams.length);
    // Freilose: die stärksten Teams der höchsten Klasse (nach Vorjahresplatz bzw. Stärke)
    const prev = S.hist.length ? S.hist[S.hist.length - 1].tables : null;
    const rank = id => { const lv = levelOf(DB, S, id); if (prev) { for (const [lg, rows] of Object.entries(prev)) { const i = rows.findIndex(r => r[0] === id); if (i >= 0) return comp(DB, lg).level * 100 + i; } } return lv * 100 + (100 - (S.str[id] || 0)); };
    const sorted = teams.slice().sort((a, b) => rank(a) - rank(b));
    const bye = sorted.slice(0, byes), play = sorted.slice(byes);
    return { id: C.id, name: C.name, teams, bye, alive: play.slice(), rounds: {}, winner: null, R1: play };
  }
  function playCupRound(DB, S, r) {
    const cup = S.cup; if (!cup || cup.rounds[r]) return;
    let pool = r === 'R1' ? cup.alive.slice() : cup.alive.concat(r === 'R2' ? cup.bye : []);
    pool = shuffle(S, pool);
    const ms = [];
    for (let i = 0; i + 1 < pool.length; i += 2) {
      let h = pool[i], a = pool[i + 1];
      // Klassentieferes Team hat Heimrecht (außer im Finale: neutraler Ort)
      if (r !== 'F' && levelOf(DB, S, a) > levelOf(DB, S, h)) [h, a] = [a, h];
      const m = decide(S, playMatch(S, h, a, { neutral: r === 'F' }));
      if (r === 'F') m.neutral = 1;
      ms.push(m);
    }
    const free = pool.length % 2 ? [pool[pool.length - 1]] : [];
    cup.rounds[r] = ms; cup.alive = ms.map(winner).concat(free);
    if (r === 'F') cup.winner = cup.alive[0];
  }

  // ---------- Relegation (Hin- und Rückspiel, Rückspiel beim Klassenhöheren) ----------
  function eligibleUp(DB, S, rows, targetLeague) {
    const T = comp(DB, targetLeague);
    return rows.map(r => r.id).filter(id => {
      const c = club(DB, id);
      if (!c.reserveOf) return true;
      if (!T.reserves) return false;
      // Reserve darf nicht in dieselbe oder eine höhere Liga als die erste Mannschaft
      const lvParent = levelOf(DB, S, c.reserveOf);
      return T.level > lvParent;
    });
  }
  function planMoves(DB, S) {
    const L = leaguesOf(DB), up = {}, down = {}, rel = [];
    const tabs = Object.fromEntries(L.map(l => [l.id, table(DB, S, l.id)]));
    for (const l of L) {
      up[l.id] = []; down[l.id] = [];
    }
    for (const l of L) {
      const rows = tabs[l.id];
      // Abstieg nur, wenn die Zielliga in der Datenbank existiert (sonst verschwindet niemand)
      if (l.downTo && S.leagues[l.downTo] && l.down) down[l.id] = rows.slice(rows.length - l.down).map(r => r.id);
      if (l.upTo && S.leagues[l.upTo] && l.up) {
        const el = eligibleUp(DB, S, rows, l.upTo);
        up[l.id] = el.slice(0, l.up);
        if (l.relUp) {
          const upper = comp(DB, l.upTo);
          const cand = el[l.up]; // nächster aufstiegsberechtigter Platz
          const relDownPos = upper.relDown;
          if (cand && relDownPos) rel.push({ upper: upper.id, lower: l.id, hi: tabs[upper.id][relDownPos - 1].id, lo: cand });
        }
      }
    }
    return { up, down, rel, tabs };
  }
  function playRelegation(DB, S) {
    const plan = planMoves(DB, S);
    plan.rel.forEach(R => {
      const m1 = playMatch(S, R.lo, R.hi), m2 = playMatch(S, R.hi, R.lo);
      const aggHi = m1.ga + m2.gh, aggLo = m1.gh + m2.ga;
      let w = aggHi > aggLo ? R.hi : aggLo > aggHi ? R.lo : null;
      if (!w) { const d = { h: R.hi, a: R.lo, gh: 0, ga: 0 }; decide(S, d); m2.et = d.et; m2.gh += d.gh; m2.ga += d.ga; if (d.pen) { m2.pen = 1; m2.ph = d.ph; m2.pa = d.pa; } w = winner(d); }
      R.legs = [m1, m2]; R.winner = w;
    });
    S.rel = plan.rel;
  }

  // ---------- Saisonende ----------
  function endSeason(DB, S) {
    const plan = planMoves(DB, S), L = leaguesOf(DB);
    const tables = Object.fromEntries(L.map(l => [l.id, plan.tabs[l.id].map(r => [r.id, r.p, r.s, r.u, r.n, r.tf, r.tg])]));
    // Relegationsergebnisse anwenden
    (S.rel || []).forEach(R => { if (R.winner === R.lo) { plan.up[R.lower].push(R.lo); plan.down[R.upper].push(R.hi); } });
    const h = { year: S.year, label: seasonLabel(S.year), tables, champ: Object.fromEntries(L.map(l => [l.id, plan.tabs[l.id][0].id])),
      cup: S.cup ? S.cup.winner : null, cupFinal: S.cup && S.cup.rounds.F ? S.cup.rounds.F[0] : null,
      up: plan.up, down: plan.down, rel: (S.rel || []).map(R => ({ upper: R.upper, lower: R.lower, hi: R.hi, lo: R.lo, winner: R.winner, legs: R.legs.map(m => [m.h, m.a, m.gh, m.ga, m.et || 0, m.pen ? m.ph + ':' + m.pa : '']) })) };
    S.hist.push(h);
    // Stärke: Leistung gegenüber Erwartung + Zufall, Auf-/Abstieg, sanfter Zug zur Klassenbasis
    for (const l of L) {
      const rows = plan.tabs[l.id], exp = rows.slice().sort((a, b) => S.str[b.id] - S.str[a.id]).map(r => r.id);
      rows.forEach((r, i) => { const e = exp.indexOf(r.id); S.str[r.id] += 0.25 * (e - i) + gauss(S) * 1.6; });
    }
    for (const l of L) {
      plan.up[l.id].forEach(id => { S.str[id] += 1.5; });
      plan.down[l.id].forEach(id => { S.str[id] -= 1.5; });
    }
    // Ligen neu zusammensetzen
    const next = Object.fromEntries(L.map(l => [l.id, S.leagues[l.id].slice()]));
    for (const l of L) {
      plan.up[l.id].forEach(id => { next[l.id] = next[l.id].filter(x => x !== id); next[l.upTo].push(id); });
      plan.down[l.id].forEach(id => { next[l.id] = next[l.id].filter(x => x !== id); next[l.downTo].push(id); });
    }
    S.leagues = next;
    for (const l of L) for (const id of S.leagues[l.id]) {
      const target = 0.4 * (BASE[l.level] - (club(DB, id).reserveOf ? 3 : 0)) + 0.6 * (S.pot[id] ?? BASE[l.level]);
      S.str[id] += 0.15 * (target - S.str[id]);
      S.str[id] = Math.round(Math.min(95, Math.max(40, S.str[id])) * 10) / 10;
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
      for (const [lg, j] of Object.entries(e.mds)) S.res[lg][j - 1] = S.fix[lg][j - 1].map(([h, a]) => playMatch(S, h, a));
    } else if (e.k === 'cup') playCupRound(DB, S, e.r);
    else if (e.k === 'rel') playRelegation(DB, S);
    else if (e.k === 'end') { const h = endSeason(DB, S); S.lastEvent = { k: 'end', h }; return S.lastEvent; }
    S.pos++; S.lastEvent = e; return e;
  }
  function playSeason(DB, S) { const y = S.year; let guard = 0; while (S.year === y && guard++ < 500) step(DB, S); }
  function nextLabel(S) { const e = S.tl[S.pos]; if (!e) return ''; if (e.k === 'md') { const m = Object.entries(e.mds); const top = m[0]; return m.length > 1 && m.every(x => x[1] === top[1]) ? `${top[1]}. Spieltag` : m.map(([lg, j]) => `${j}. Spieltag ${lg}`).join(' · '); } if (e.k === 'cup') return 'DFB-Pokal: ' + CUP_NAMES[e.r]; if (e.k === 'rel') return 'Relegation'; return 'Saisonabschluss'; }
  function currentMd(DB, S, lg) { let n = 0; S.res[lg].forEach((md, i) => { if (md.some(Boolean)) n = i + 1; }); return n; }

  return { VERSION, index, newGame, step, playSeason, table, seasonLabel, leaguesOf, club, comp, levelOf, CUP_ROUNDS, CUP_NAMES, winner, nextLabel, currentMd, planMoves };
})();
if (typeof module !== 'undefined') module.exports = Engine;
