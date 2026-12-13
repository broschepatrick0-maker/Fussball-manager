// Langzeittest des Spielmotors: N Saisons, prüft Invarianten jede Saison.
// Aufruf: node tests/engine.test.js [Saisons] [Seed]
const Engine = require('../src/engine.js');
const DB = Engine.index(JSON.parse(require('fs').readFileSync(__dirname + '/../data/db.json', 'utf8')));
const N = +(process.argv[2] || 100), seed = +(process.argv[3] || 12345);
const S = Engine.newGame(DB, seed);
const L = Engine.leaguesOf(DB), all = new Set(L.flatMap(l => S.leagues[l.id]));
let fail = 0; const err = m => { fail++; if (fail < 25) console.log('FEHLER', S.year, m); };
const st = { goals: 0, games: 0, champs: {}, cups: {}, size: {}, forced: 0, po: 0, rotDirect: {}, cupSize: new Set(), maxStr: 0, minStr: 100 };
const C = id => DB._club[id];
for (let i = 0; i < N; i++) {
  for (const l of L) { // Spielplan
    const t = S.leagues[l.id], pairs = new Map();
    S.fix[l.id].forEach(md => { const seen = new Set(); md.forEach(([h, a]) => { if (seen.has(h) || seen.has(a)) err(`${l.id}: Team doppelt am Spieltag`); seen.add(h); seen.add(a); pairs.set(h + '>' + a, (pairs.get(h + '>' + a) || 0) + 1); }); });
    for (const h of t) for (const a of t) if (h !== a && pairs.get(h + '>' + a) !== 1) err(`${l.id}: ${h}-${a} ${pairs.get(h + '>' + a) || 0}x`);
  }
  if (S.cup) { st.cupSize.add(S.cup.teams.length); if (S.cup.teams.some(id => C(id).reserveOf)) err('Reserve im Pokal'); if (new Set(S.cup.teams).size !== S.cup.teams.length) err('Pokalteam doppelt'); }
  Engine.playSeason(DB, S);
  const h = S.hist[S.hist.length - 1];
  for (const l of L) { const rows = h.tables[l.id]; if (rows.some(r => r[2] + r[3] + r[4] !== (rows.length - 1) * 2)) err(`${l.id}: nicht alle Spiele gespielt`);
    rows.forEach(r => { st.goals += r[5]; }); st.games += rows.length * (rows.length - 1);
    (st.champs[l.id] = st.champs[l.id] || {})[h.champ[l.id]] = (st.champs[l.id][h.champ[l.id]] || 0) + 1; }
  if (S.cup !== null && !h.cup) err('kein Pokalsieger');
  if (h.cup) st.cups[h.cup] = (st.cups[h.cup] || 0) + 1;
  st.forced += h.moves.filter(m => m[3].startsWith('Zwangsabstieg')).length;
  st.po += h.ties.filter(t => t.kind === 'po').length; st.rnd = (st.rnd || 0) + h.ties.filter(t => t.kind === 'round').length;
  h.ties.filter(t => t.kind === 'round').forEach(t => { if (t.winners.length !== t.up) err('Aufstiegsrunde: falsche Zahl Aufsteiger'); });
  if (h.rotNow) st.rotDirect[h.rotNow] = (st.rotDirect[h.rotNow] || 0) + 1;
  // Invarianten nach dem Saisonwechsel
  const now = L.flatMap(l => S.leagues[l.id]);
  if (now.length !== all.size || new Set(now).size !== all.size || now.some(id => !all.has(id))) err('Verein verschwunden oder doppelt');
  for (const l of L) {
    const n = S.leagues[l.id].length;
    (st.size[l.id] = st.size[l.id] || [99, 0]); st.size[l.id][0] = Math.min(st.size[l.id][0], n); st.size[l.id][1] = Math.max(st.size[l.id][1], n);
    if (Engine.canRelegate(DB, S, l) && n !== l.size) err(`${l.id}: ${n} statt ${l.size}`);
    if (n < 6) err(`${l.id}: nur noch ${n} Vereine`); // Ligen ohne Abstieg (noch keine Liga darunter) dürfen schwanken
    for (const id of S.leagues[l.id]) { const c = C(id); if (!c.reserveOf) continue;
      if (!l.reserves) err(`Reserve ${id} in ${l.id}`);
      const p = Engine.levelOf(DB, S, c.reserveOf);
      // zu hoch nur erlaubt, wenn es (noch) keine tiefere Liga zum Zwangsabstieg gibt
      if (l.level < Engine.minLevelReserve(p) && Engine.canRelegate(DB, S, l)) err(`Reserve ${id} (${l.id}) zu hoch, erste Mannschaft in Klasse ${p}`);
      if (l.level <= p && Engine.canRelegate(DB, S, l)) err(`Reserve ${id} gleich hoch/höher als ${c.reserveOf}`); }
  }
  Object.values(S.str).forEach(v => { st.maxStr = Math.max(st.maxStr, v); st.minStr = Math.min(st.minStr, v); });
}
const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => C(k).short + ' ' + v).join(', ');
console.log(`${N} Saisons ${S.start}–${S.year - 1} · ${all.size} Vereine · Tore/Spiel ${(st.goals / st.games).toFixed(2)} · Stärke ${st.minStr}–${st.maxStr}`);
for (const l of L) console.log(`  ${l.name.padEnd(22)} Größe ${st.size[l.id].join('–')} · ${Object.keys(st.champs[l.id]).length} Meister · ${top(st.champs[l.id])}`);
console.log(`  Pokal: ${[...st.cupSize].join('/')} Teilnehmer · ${Object.keys(st.cups).length} Sieger · ${top(st.cups)}`);
console.log(`  Zwangsabstiege Reserven: ${st.forced} · Aufstiegsspiele: ${st.po} · Aufstiegsrunden: ${st.rnd || 0} · Rotation direkt: ${Object.entries(st.rotDirect).map(([k, v]) => k + ' ' + v).join(', ')}`);
console.log(fail ? `❌ ${fail} Fehler` : '✅ alle Prüfungen bestanden');
process.exit(fail ? 1 : 0);
