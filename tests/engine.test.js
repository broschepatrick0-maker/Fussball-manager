// Langzeittest des Spielmotors: 100 Saisons, prüft Invarianten jede Saison.
// Aufruf: node tests/engine.test.js [Saisons] [Seed]
const Engine = require('../src/engine.js');
const DB = Engine.index(JSON.parse(require('fs').readFileSync(__dirname + '/../data/db.json', 'utf8')));
const N = +(process.argv[2] || 100), seed = +(process.argv[3] || 12345);
const S = Engine.newGame(DB, seed);
const L = Engine.leaguesOf(DB), all = new Set(L.flatMap(l => S.leagues[l.id]));
let fail = 0; const err = m => { fail++; if (fail < 30) console.log('FEHLER', S.year, m); };
const stats = { goals: 0, games: 0, home: 0, draw: 0, champs: {}, cups: {}, up: {}, maxStr: 0, minStr: 100, et: 0, pen: 0, cupGames: 0 };
for (let i = 0; i < N; i++) {
  // Spielplan prüfen
  for (const l of L) {
    const t = S.leagues[l.id], pairs = new Map();
    S.fix[l.id].forEach(md => { const seen = new Set(); md.forEach(([h, a]) => { if (seen.has(h) || seen.has(a)) err(`${l.id}: Team doppelt am Spieltag`); seen.add(h); seen.add(a); pairs.set(h + '>' + a, (pairs.get(h + '>' + a) || 0) + 1); }); });
    for (const h of t) for (const a of t) if (h !== a && pairs.get(h + '>' + a) !== 1) err(`${l.id}: ${h}-${a} ${pairs.get(h + '>' + a) || 0}x`);
    if (S.fix[l.id].length !== (t.length - 1) * 2) err(`${l.id}: ${S.fix[l.id].length} Spieltage`);
  }
  Engine.playSeason(DB, S);
  const h = S.hist[S.hist.length - 1];
  // alle Spiele gespielt?
  for (const l of L) { const rows = h.tables[l.id]; if (rows.some(r => r[2] + r[3] + r[4] !== (rows.length - 1) * 2)) err(`${l.id}: nicht alle Spiele gespielt`);
    rows.forEach(r => { stats.goals += r[5]; }); stats.games += rows.length * (rows.length - 1);
    stats.champs[l.id] = stats.champs[l.id] || {}; stats.champs[l.id][h.champ[l.id]] = (stats.champs[l.id][h.champ[l.id]] || 0) + 1; }
  if (DB.comps.some(c => c.type === 'cup') && !h.cup) err('kein Pokalsieger');
  if (h.cup) stats.cups[h.cup] = (stats.cups[h.cup] || 0) + 1;
  // Invarianten nach Saisonwechsel
  const now = L.flatMap(l => S.leagues[l.id]);
  if (now.length !== all.size || new Set(now).size !== all.size || now.some(id => !all.has(id))) err('Verein verschwunden oder doppelt');
  for (const l of L) {
    if (S.leagues[l.id].length !== l.size) err(`${l.id}: ${S.leagues[l.id].length} statt ${l.size}`);
    for (const id of S.leagues[l.id]) { const c = DB._club[id];
      if (c.reserveOf && !l.reserves) err(`Reserve ${id} in ${l.id}`);
      // Gleich hoch wie die erste Mannschaft nur erlaubt, wenn es (noch) keine tiefere Liga zum Zwangsabstieg gibt
      if (c.reserveOf && Engine.levelOf(DB, S, c.reserveOf) > l.level) err(`Reserve ${id} höher als ${c.reserveOf}`);
      if (c.reserveOf && Engine.levelOf(DB, S, c.reserveOf) === l.level && l.downTo && S.leagues[l.downTo]) err(`Reserve ${id} gleich hoch wie ${c.reserveOf}`); }
  }
  Object.values(S.str).forEach(v => { stats.maxStr = Math.max(stats.maxStr, v); stats.minStr = Math.min(stats.minStr, v); });
}
// Pokal-Stichprobe der letzten Saison im Verlauf? -> Statistik über eine Extra-Saison
const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => DB._club[k].short + ' ' + v).join(', ');
console.log(`${N} Saisons ${S.start}–${S.year - 1} · Tore/Spiel ${(stats.goals / stats.games).toFixed(2)} · Stärke ${stats.minStr}–${stats.maxStr}`);
for (const l of L) console.log(`  Meister ${l.name}: ${Object.keys(stats.champs[l.id]).length} verschiedene · ${top(stats.champs[l.id])}`);
console.log(`  Pokalsieger: ${Object.keys(stats.cups).length} verschiedene · ${top(stats.cups)}`);
const last = S.hist[S.hist.length - 1];
console.log('  Letzte Relegation:', last.rel.map(r => `${DB._club[r.hi].short}–${DB._club[r.lo].short}: ${r.legs.map(m => m[2] + ':' + m[3]).join(', ')} → ${DB._club[r.winner].short}`).join(' | '));
console.log(fail ? `❌ ${fail} Fehler` : '✅ alle Prüfungen bestanden');
process.exit(fail ? 1 : 0);
