// =====================================================================
// Oberfläche – liest DB (eingebettet) + Spielstand S, schreibt nur über Engine
// =====================================================================
(() => {
  Engine.index(DB);
  const SAVE_KEY = 'kbm-spielstand-1';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const C = id => DB._club[id] || { id, name: id, short: id };
  const SH = id => C(id).short || C(id).name;
  const EU = c => S.euro && S.euro[c];
  const euIds = () => S.euro ? Object.keys(S.euro) : [];
  const RD = { LP: 'Ligaphase', PO: 'Play-offs', AF: 'Achtelfinale', VF: 'Viertelfinale', HF: 'Halbfinale', F: 'Finale', W: 'Sieger' };
  const L = () => Engine.leaguesOf(DB);
  let S = null, view = { p: 'home' }, confirmNew = false;

  // ---------- Speichern ----------
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { } }
  function load() { try { const x = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (x && x.v === Engine.VERSION && x.leagues && Object.keys(x.leagues).every(k => DB._comp[k])) return x; } catch (e) { } return null; }

  // ---------- Vereinsfarben -> Abzeichen ----------
  const COL = { rot: '#c8102e', weiß: '#ffffff', weiss: '#ffffff', schwarz: '#151515', gelb: '#f7d117', blau: '#0b4ea2', grün: '#00843d', gruen: '#00843d', lila: '#6a2c91', violett: '#6a2c91', braun: '#6b4226', orange: '#f07d00', grau: '#8a8d8f', silber: '#b8bcc0', gold: '#c9a227', himmelblau: '#6cace4', hellblau: '#6cace4', dunkelblau: '#0a2c6b', weinrot: '#7b1e2b' };
  function cols(id) { const c = C(id).colors || ''; const x = c.toLowerCase().split(/[-\/ ,]+/).map(w => COL[w]).filter(Boolean); return x.length ? x : ['#9aa39e', '#e6e3da']; }
  function badge(id, cls = 'badge') { const c = cols(id); const bg = c.length === 1 ? c[0] : c.length === 2 ? `linear-gradient(90deg,${c[0]} 50%,${c[1]} 50%)` : `linear-gradient(90deg,${c[0]} 33%,${c[1]} 33% 66%,${c[2]} 66%)`; return `<i class="${cls}" style="background:${bg}"></i>`; }
  // Langer Name, auf schmalen Bildschirmen automatisch der Kurzname
  const tl = (id, short) => `<button class="tl" data-a="club:${esc(id)}" title="${esc(C(id).name)}">${badge(id)}${short ? `<span class="nm">${esc(SH(id))}</span>` : `<span class="nm full">${esc(C(id).name)}</span><span class="nm sh">${esc(SH(id))}</span>`}</button>`;

  // ---------- Kopf ----------
  function header() {
    const e = S.tl[S.pos];
    $('seasonLbl').innerHTML = `<b>Saison ${Engine.seasonLabel(S.year)}</b><span>Als Nächstes: ${esc(Engine.nextLabel(S))}</span>`;
    $('bNew').textContent = confirmNew ? 'Wirklich neu?' : '⟲';
    $('bNew').title = 'Neues Spiel';
    const tabs = [['home', 'Übersicht'], ...levels().map(g => g.length === 1 ? ['lg:' + g[0].id, g[0].name] : ['grp:' + g[0].level, groupName(g)]), ...(S.cup ? [['cup', S.cup.name]] : []), ...(S.euro ? [['eu', 'Europapokal']] : []), ['clubs', 'Vereine'], ['hist', 'Historie']];
    $('tabs').innerHTML = tabs.map(([k, n]) => `<button data-a="${k}" class="${cur() === k ? 'on' : ''}">${esc(n)}</button>`).join('');
  }
  const cur = () => { if (view.p === 'lg') { const g = levels().find(g => g.some(l => l.id === view.lg)); return g && g.length > 1 ? 'grp:' + g[0].level : 'lg:' + view.lg; } return view.p === 'club' ? 'clubs' : view.p; };
  const euName = c => (EU(c) && EU(c).name) || c;
  // Ligen je Spielklasse gruppiert (z. B. fünf Regionalligen = eine Gruppe)
  function levels() { const m = {}; L().forEach(l => (m[l.level] = m[l.level] || []).push(l)); return Object.keys(m).sort((a, b) => a - b).map(k => m[k]); }
  const GROUP_NAMES = { 4: 'Regionalligen', 5: 'Oberligen', 6: 'Landesligen', 7: 'Bezirksligen', 8: 'Kreisligen' };
  function groupName(g) { if (GROUP_NAMES[g[0].level]) return GROUP_NAMES[g[0].level]; const n = g[0].name.replace(/\s+\S+$/, ''); return g.every(l => l.name.startsWith(n)) ? n + 'en' : g[0].level + '. Spielklasse'; }
  const shortLg = n => n.replace(/^(Regionalliga|Oberliga|NOFV-Oberliga)\s+/, x => x.startsWith('NOFV') ? 'NOFV ' : '');

  // ---------- Tabelle ----------
  // Zonen nach Platz; bei Meister-Aufstieg wird der erste aufstiegsberechtigte Verein markiert
  function zones(lg, rows) {
    const c = DB._comp[lg], n = S.leagues[lg].length, z = {};
    const upOk = c.upTo && S.leagues[c.upTo], downOk = Engine.canRelegate(DB, S, c);
    if (upOk && (c.promo || c.promo2)) { const T = DB._comp[c.upTo]; const el = []; rows.forEach((r, i) => { if (!C(r.id).reserveOf || (T.reserves && T.level >= Engine.minLevelReserve(Engine.levelOf(DB, S, C(r.id).reserveOf)))) el.push(i); });
      const cls = p => p === 'direkt' || (p === 'Rotation' && Engine.rotationLeague(DB, S) === lg) ? 'zu' : 'zr';
      if (c.promo && el[0] != null) z[el[0] + 1] = cls(c.promo); if (c.promo2 && el[1] != null) z[el[1] + 1] = cls(c.promo2); }
    else if (upOk) { for (let i = 1; i <= (c.up || 0); i++) z[i] = 'zu'; if (c.relUp) z[c.relUp] = 'zr'; }
    if (downOk) { for (let i = n - (c.down || 0) + 1; i <= n; i++) z[i] = 'zd'; if (c.relDown) z[c.relDown] = 'zr'; }
    return z;
  }
  function tableHTML(lg, opts = {}) {
    const rows = Engine.table(DB, S, lg), z = zones(lg, rows), c = DB._comp[lg];
    const show = opts.compact ? rows.filter((r, i) => i < 4 || i >= rows.length - 3) : rows;
    const resv = id => C(id).reserveOf ? ' <span class="pill full" title="Zweite Mannschaft – nicht aufstiegsberechtigt in Ligen ohne Reserven">II</span>' : '';
    return `<div class="scroll"><table><thead><tr><th class="l">#</th><th class="l">Verein</th><th>Sp</th>${opts.compact ? '' : '<th class="hide-s">S</th><th class="hide-s">U</th><th class="hide-s">N</th>'}<th>Tore</th><th>Diff</th><th>Pkt</th>${opts.compact ? '' : '<th class="l hide-s">Form</th>'}</tr></thead><tbody>
    ${show.map(r => { const i = rows.indexOf(r) + 1; const gap = opts.compact && i === rows.length - 2 && rows.length > 7 ? '<tr><td colspan="9" class="meta" style="text-align:center">…</td></tr>' : '';
      return gap + `<tr class="${z[i] || ''}"><td class="pos l">${i}</td><td class="l">${tl(r.id, opts.compact)}${resv(r.id)}</td><td>${r.sp}</td>${opts.compact ? '' : `<td class="hide-s">${r.s}</td><td class="hide-s">${r.u}</td><td class="hide-s">${r.n}</td>`}<td>${r.tf}:${r.tg}</td><td>${r.tf - r.tg > 0 ? '+' : ''}${r.tf - r.tg}</td><td class="pts">${r.p}</td>${opts.compact ? '' : `<td class="l hide-s"><span class="form">${r.form.slice(-5).map(f => `<i class="${f}">${f}</i>`).join('')}</span></td>`}</tr>`; }).join('')}
    </tbody></table></div>
    ${opts.compact ? '' : `<div class="legend">${Object.values(z).includes('zu') ? `<span class="u">Aufstieg</span>` : ''}${Object.values(z).includes('zr') ? `<span class="r">${c.promo === 'Rotation' ? 'Aufstiegsspiele' : c.promo && c.promo !== 'direkt' || c.promo2 ? 'Aufstiegsrunde' : 'Relegation'}</span>` : ''}${Object.values(z).includes('zd') ? '<span class="d">Abstieg</span>' : ''}${!Engine.canRelegate(DB, S, c) ? `<span class="n">Noch kein Abstieg – die Liga darunter ist noch nicht in der Datenbank</span>` : ''}${c.promo ? `<span class="n">Meister: ${c.promo === 'direkt' ? 'steigt direkt auf' : c.promo === 'Rotation' ? (Engine.rotationLeague(DB, S) === c.id ? 'steigt diese Saison direkt auf (Rotation)' : 'Aufstiegsspiele (Rotation)') : 'Aufstiegsrunde ' + esc(c.promo)}${c.promo2 ? ' · Vizemeister: ' + (c.promo2 === 'direkt' ? 'steigt direkt auf' : 'Aufstiegsrunde ' + esc(c.promo2)) : ''}</span>` : ''}</div>`}`;
  }
  function matchHTML(m, opts = {}) {
    if (!m) return '';
    const w = m.gh > m.ga || (m.pen && m.ph > m.pa) ? 'h' : m.ga > m.gh || (m.pen && m.pa > m.ph) ? 'a' : '';
    const x = [m.et && !m.pen ? 'n. V.' : '', m.pen ? `i. E. ${m.ph}:${m.pa}` : '', m.neutral ? 'Endspiel, neutraler Ort' : '', opts.x || ''].filter(Boolean).join(' · ');
    return `<div class="match"><span class="h ${w === 'h' ? 'w' : ''}">${tl(m.h, true)}</span><span class="sc">${m.gh}:${m.ga}</span><span class="a ${w === 'a' ? 'w' : ''}">${tl(m.a, true)}</span>${x ? `<span class="x">${esc(x)}</span>` : ''}</div>`;
  }

  // ---------- Seiten ----------
  function pageHome() {
    const last = S.hist[S.hist.length - 1];
    const lastEv = S.lastEvent;
    let news = '';
    // Ergebnisse: einzelne Ligen voll, Ligagruppen (Regional-/Oberligen) nur als Hinweis – sonst wird die Seite endlos
    if (lastEv && lastEv.k === 'md') news = levels().map(g => { const ls = g.filter(l => lastEv.mds[l.id]); if (!ls.length) return '';
      if (g.length === 1) { const l = ls[0], j = lastEv.mds[l.id]; return `<div class="card"><h3>${esc(l.name)} · ${j}. Spieltag</h3>${S.res[l.id][j - 1].map(m => matchHTML(m)).join('')}</div>`; }
      return `<div class="card"><div class="hd" style="margin:0"><h3 style="margin:0">${esc(groupName(g))}</h3><button class="tl meta" data-a="grp:${g[0].level}">Ergebnisse & Tabellen →</button></div><div class="meta">${ls.length} Ligen haben gespielt</div></div>`; }).join('');
    else if (lastEv && lastEv.k === 'cup') news = `<div class="card"><h3>${esc(S.cup.name)} · ${Engine.CUP_NAMES[lastEv.r]}</h3>${(S.cup.rounds[lastEv.r] || []).map(m => matchHTML(m)).join('')}</div>`;
    else if (lastEv && lastEv.k === 'euro') news = euroNews(lastEv);
    else if (lastEv && lastEv.k === 'rel') news = relHTML(S.rel);
    else if (lastEv && lastEv.k === 'end') news = seasonSummary(lastEv.h);
    const nClubs = L().reduce((a, l) => a + S.leagues[l.id].length, 0);
    const realTxt = [].concat(S.realUntil ? Object.entries(S.realUntil).map(([lg, j]) => `${esc(DB._comp[lg].name)} bis zum ${j}. Spieltag`) : [], S.realCup ? [`DFB-Pokal bis zur ${esc(Engine.CUP_NAMES[S.realCup])}`] : [], euIds().filter(c => EU(c).realMd).map(c => `${esc(euName(c))} bis zum ${EU(c).realMd}. Spieltag`)).join(', ');
    const start = S.intro ? `<div class="card"><h2>Willkommen!</h2><p>Saison ${Engine.seasonLabel(S.year)} mit ${nClubs} Vereinen in ${L().length} Ligen${S.cup ? ` und dem ${esc(S.cup.name)}` : ''}. Mit <b>▶ Weiter</b> geht es Schritt für Schritt, mit <b>⏩ Saison</b> spielst du die ganze Saison durch.</p>
      ${realTxt ? `<p class="note">Das Spiel startet mit dem <b>echten Stand</b>: ${realTxt}. Alles andere ist bis zum gleichen Zeitpunkt simuliert.</p>` : ''}</div>` : '';
    return `${start}<div class="grid"><div>${news}${last && !(lastEv && lastEv.k === 'end') ? `<div class="card"><h3>Vorsaison ${esc(last.label)}</h3>${champsLine(last)}</div>` : ''}</div>
      <div>${levels().map(g => g.length === 1 ? `<div class="card"><div class="hd"><h3 style="margin:0">${esc(g[0].name)}</h3><button class="tl meta" data-a="lg:${g[0].id}">ganze Tabelle →</button></div>${tableHTML(g[0].id, { compact: true })}</div>`
        : `<div class="card"><div class="hd"><h3 style="margin:0">${esc(groupName(g))}</h3><button class="tl meta" data-a="grp:${g[0].level}">alle Tabellen →</button></div>${g.length > 6 ? `<div class="meta" style="margin:4px 0">Tabellenführer</div>${g.map(l => { const x = Engine.table(DB, S, l.id)[0]; return `<div class="match" style="grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) 40px"><span class="meta">${esc(shortLg(l.name))}</span>${tl(x.id, true)}<b style="text-align:right">${x.p}</b></div>`; }).join('')}`
          : g.map(l => { const r = Engine.table(DB, S, l.id); return `<div class="meta" style="margin-top:6px">${esc(l.name)}</div>${r.slice(0, 2).map((x, i) => `<div class="match" style="grid-template-columns:22px 1fr 44px"><b>${i + 1}.</b>${tl(x.id, true)}<b style="text-align:right">${x.p}</b></div>`).join('')}`; }).join('')}</div>`).join('')}</div></div>`;
  }
  function champsLine(h) { return `<div class="facts">${levels().map(g => g.length === 1 ? (h.champ[g[0].id] ? `<dt>Meister ${esc(g[0].name)}</dt><dd>${tl(h.champ[g[0].id])}</dd>` : '')
      : `<dt>Meister ${esc(groupName(g))}</dt><dd>${g.filter(l => h.champ[l.id]).map(l => `${tl(h.champ[l.id], true)} <span class="meta">(${esc(shortLg(l.name))})</span>`).join(', ')}</dd>`).join('')}${h.cup ? `<dt>${esc(DB.comps.find(c => c.type === 'cup').name)}</dt><dd>${tl(h.cup)}</dd>` : ''}${h.euro ? Object.entries(h.euro).filter(([, x]) => x.w).map(([c, x]) => `<dt>${esc(euCompName(c))}</dt><dd>${tl(x.w)}${C(x.w).intl ? ` <span class="meta">(${esc(C(x.w).country)})</span>` : ''}</dd>`).join('') : ''}</div>`; }
  const euCompName = c => ((DB.euro && DB.euro.comps) || []).find(x => x.id === c)?.name || c;
  function seasonSummary(h) {
    const by = {}; (h.moves || []).forEach(([id, from, to, why]) => (by[from] = by[from] || []).push({ id, to, why }));
    const moves = L().filter(l => by[l.id]).map(l => { const u = by[l.id].filter(m => DB._comp[m.to].level < l.level), d = by[l.id].filter(m => DB._comp[m.to].level > l.level);
      return `<dt>${esc(l.name)}</dt><dd>${u.length ? `<div><span class="pill up">Auf</span> ${u.map(m => tl(m.id, true) + (/Nachr/.test(m.why) ? ' <span class="meta">(Nachrücker)</span>' : '')).join(', ')}</div>` : ''}${d.length ? `<div><span class="pill down">Ab</span> ${d.map(m => tl(m.id, true) + (m.why.startsWith('Zwang') ? ' <span class="meta">(Zwangsabstieg Reserve)</span>' : '')).join(', ')}</div>` : ''}</dd>`; }).join('');
    return `<div class="card"><h2>Saison ${esc(h.label)} beendet</h2>${champsLine(h)}${h.cupFinal ? `<h3 style="margin-top:12px">Pokalfinale</h3>${matchHTML(h.cupFinal)}` : ''}${h.euro ? `<h3 style="margin-top:12px">Deutsche Teams im Europapokal</h3><dl class="facts">${Object.entries(h.euro).map(([c, x]) => `<dt>${esc(euCompName(c))}</dt><dd>${(x.t || []).filter(([id]) => !C(id).intl).map(([id, r]) => `${tl(id, true)} <span class="meta">(${esc(RD[r])})</span>`).join(', ') || '–'}</dd>`).join('')}</dl>` : ''}<h3 style="margin-top:12px">Auf- und Abstieg</h3><dl class="facts">${moves}</dl></div>${relHTML(h.ties)}`;
  }
  function legM(m) { return Array.isArray(m) ? { h: m[0], a: m[1], gh: m[2], ga: m[3], et: m[4], pen: !!m[5], ph: m[5] ? +m[5].split(':')[0] : 0, pa: m[5] ? +m[5].split(':')[1] : 0 } : m; }
  function relHTML(ties) {
    if (!ties || !ties.length) return '';
    return `<div class="card"><h3>Relegation & Aufstieg</h3>${ties.map(T => {
      if (T.kind === 'round') { const R = (DB.rounds || []).find(r => r.id === T.round) || {};
        return `<div class="meta" style="margin-top:8px">Aufstiegsrunde ${esc(T.round)} zur ${esc(DB._comp[T.upper].name)} · ${esc(R.mode || '')}</div>
        ${T.table ? `<table style="margin:4px 0"><tbody>${T.table.map((r, i) => `<tr class="${i < T.up ? 'zu' : ''}"><td class="pos l">${i + 1}</td><td class="l">${tl(r[0], true)} <span class="meta">${esc(T.part.find(x => x.id === r[0]).rank)} ${esc(shortLg(DB._comp[T.part.find(x => x.id === r[0]).lg].name))}</span></td><td>${r[2]}:${r[3]}</td><td class="pts">${r[1]}</td></tr>`).join('')}</tbody></table>` : ''}
        ${(T.games || []).map(m => matchHTML(legM(m))).join('')}<div class="meta" style="text-align:center;margin:4px 0 8px">Aufsteiger: <b>${T.winners.map(id => esc(C(id).name)).join(', ')}</b></div>`; }
      const title = T.kind === 'rel' ? `Relegation ${esc(DB._comp[T.upper].name)} / ${esc(DB._comp[T.lower].name)}` : `Aufstiegsspiele zur ${esc(DB._comp[T.upper].name)}: Meister ${esc(DB._comp[T.la].name)} gegen Meister ${esc(DB._comp[T.lb].name)}`;
      const res = T.kind === 'rel' ? (T.winner === T.lo ? 'Aufsteiger' : 'Klassenerhalt') : 'Aufsteiger';
      return `<div class="meta" style="margin-top:8px">${title}</div>${T.legs.map((m, i) => matchHTML(legM(m), { x: i ? 'Rückspiel' : 'Hinspiel' })).join('')}<div class="meta" style="text-align:center;margin:4px 0 8px">${res}: <b>${esc(C(T.winner).name)}</b></div>`; }).join('')}</div>`;
  }
  // ---------- Europapokal ----------
  const flag = id => C(id).intl ? `<span class="meta cty">${esc(C(id).country)}</span>` : '';
  function euZones(E) { const c = (DB.euro.comps || []).find(x => x.id === E.id) || {}; return i => i <= (c.direct || 8) ? 'zu' : i >= (c.poFrom || 9) && i <= (c.poTo || 24) ? 'zr' : ''; }
  function euTableHTML(c, opts = {}) {
    const E = EU(c), rows = Engine.euroTable(DB, S, c), z = euZones(E), de = id => !C(id).intl;
    const show = opts.de ? rows.filter(r => de(r.id)) : rows;
    return `<div class="scroll"><table><thead><tr><th class="l">#</th><th class="l">Verein</th><th class="l hide-s">Land</th><th>Sp</th><th>Tore</th><th>Diff</th><th>Pkt</th></tr></thead><tbody>
      ${show.map(r => { const i = rows.indexOf(r) + 1; return `<tr class="${z(i)}${de(r.id) ? ' de' : ''}"><td class="pos l">${i}</td><td class="l">${tl(r.id, opts.de)}</td><td class="l hide-s meta">${esc(C(r.id).country || 'Deutschland')}</td><td>${r.sp}</td><td>${r.tf}:${r.tg}</td><td>${r.tf - r.tg > 0 ? '+' : ''}${r.tf - r.tg}</td><td class="pts">${r.p}</td></tr>`; }).join('')}</tbody></table></div>
      ${opts.de ? '' : `<div class="legend"><span class="u">Achtelfinale</span><span class="r">Play-offs</span><span class="n">Platz 25–36 scheidet aus</span></div>`}`;
  }
  function tieHTML(t, r) {
    const ms = (t.legs || []).map((m, i) => matchHTML(m, { x: r === 'F' ? '' : i ? 'Rückspiel' : 'Hinspiel' })).join('');
    const agg = t.legs && t.legs.length === 2 ? `${t.legs[0].gh + t.legs[1].ga}:${t.legs[0].ga + t.legs[1].gh}` : '';
    return `<div class="tie">${ms || `<div class="match"><span class="h">${tl(t.a, true)}</span><span class="sc">–</span><span class="a">${tl(t.b, true)}</span></div>`}${t.winner && r !== 'F' ? `<div class="meta" style="text-align:center;margin:2px 0 6px">${agg ? `Gesamt ${agg} · ` : ''}weiter: <b>${esc(C(t.winner).name)}</b></div>` : ''}</div>`;
  }
  function pageEuro() {
    const ids = euIds(), c = ids.includes(view.ec) ? view.ec : ids[0], E = EU(c), nMd = E.fix.length;
    const played = E.res.reduce((n, md, i) => md.some(Boolean) ? i + 1 : n, 0), md = Math.min(nMd, Math.max(1, view.emd || played || 1));
    const games = E.fix[md - 1].map(([h, a], i) => E.res[md - 1][i] || { h, a, gh: '–', ga: '–' });
    const ko = Engine.EURO_ROUNDS.filter(r => E.ko[r] && E.ko[r].length).reverse();
    const de = E.teams.filter(id => !C(id).intl);
    return `<div class="chips">${ids.map(x => `<button data-a="eu:${x}" class="${x === c ? 'on' : ''}">${esc(euName(x))}</button>`).join('')}</div>
      <div class="grid lgrid"><div class="card"><div class="hd"><div><div class="meta">${E.teams.length} Teams · Saison ${Engine.seasonLabel(S.year)} · deutsche Teams: ${de.map(id => esc(SH(id))).join(', ') || '–'}</div><h2>${esc(E.name)}</h2></div><span class="pill">${played} von ${nMd} Spieltagen</span>${E.realMd && S.year === S.start ? ` <span class="pill gold" title="Echte Ergebnisse aus der Datenbank">echt bis ${E.realMd}. Spieltag</span>` : ''}${E.winner ? ` <span class="pill gold">Sieger: ${esc(C(E.winner).name)}</span>` : ''}</div>${euTableHTML(c)}</div>
      <div>${ko.map(r => `<div class="card"><h3>${RD[r]}</h3>${E.ko[r].map(t => tieHTML(t, r)).join('')}</div>`).join('')}
      <div class="card"><h3>Ligaphase</h3><div class="mdsel"><button data-a="emd:${md - 1}" ${md <= 1 ? 'disabled' : ''}>‹</button><select id="emdSel">${E.fix.map((_, i) => `<option value="${i + 1}"${i + 1 === md ? ' selected' : ''}>${i + 1}. Spieltag</option>`).join('')}</select><button data-a="emd:${md + 1}" ${md >= nMd ? 'disabled' : ''}>›</button></div>
      ${games.map(m => matchHTML(m)).join('')}<p class="meta" style="margin-top:10px">Jedes Team spielt ${nMd} Spiele gegen ${nMd} verschiedene Gegner, ausgelost nach Töpfen – nie gegen Teams aus dem eigenen Land. Platz 1–8 direkt ins Achtelfinale, Platz 9–24 in die Play-offs (Hin- und Rückspiel), danach K.-o. bis zum Finale auf neutralem Platz.</p></div></div></div>`;
  }
  function euroNews(ev) {
    return ev.items.map(it => { const E = EU(it.c); if (!E) return '';
      let ms = [];
      if (it.r === 'LP') ms = E.res[it.md - 1].filter(m => m && (!C(m.h).intl || !C(m.a).intl));
      else ms = (E.ko[it.r] || []).filter(t => !C(t.a).intl || !C(t.b).intl || it.r === 'F' || it.r === 'HF' || it.r === 'VF').map(t => t.legs && t.legs[it.r === 'F' ? 0 : (it.leg || 1) - 1]).filter(Boolean);
      const title = `${esc(E.name)} · ${it.r === 'LP' ? it.md + '. Spieltag' : RD[it.r] + (it.r === 'F' ? '' : it.leg === 1 ? ', Hinspiele' : ', Rückspiele')}`;
      const extra = it.r === 'F' && E.winner ? `<div class="meta" style="text-align:center;margin-top:4px">Sieger: <b>${esc(C(E.winner).name)}</b></div>` : '';
      return `<div class="card"><div class="hd" style="margin:0"><h3 style="margin:0">${title}</h3><button class="tl meta" data-a="eu:${it.c}">alles →</button></div>${ms.length ? ms.map(m => matchHTML(m)).join('') : '<div class="meta">Keine deutschen Teams dabei.</div>'}${extra}</div>`; }).join('');
  }
  function pageLeague() {
    const lg = view.lg, c = DB._comp[lg], nMd = S.fix[lg].length, played = Engine.currentMd(DB, S, lg);
    const md = Math.min(nMd, Math.max(1, view.md || played || 1));
    const games = S.fix[lg][md - 1].map(([h, a], i) => S.res[lg][md - 1][i] || { h, a, gh: '–', ga: '–' });
    const grp = levels().find(g => g.some(x => x.id === lg));
    const chips = grp.length > 1 ? `<div class="chips">${grp.map(x => `<button data-a="lg:${x.id}" class="${x.id === lg ? 'on' : ''}">${esc(shortLg(x.name))}</button>`).join('')}</div>` : '';
    return `${chips}<div class="grid lgrid"><div class="card"><div class="hd"><div><div class="meta">${c.level}. Spielklasse · ${S.leagues[lg].length} Vereine · Saison ${Engine.seasonLabel(S.year)}</div><h2>${esc(c.name)}</h2></div><span class="pill">${played} von ${nMd} Spieltagen</span>${S.realUntil && S.realUntil[lg] && S.year === S.start ? ` <span class="pill gold" title="Echte Ergebnisse aus der Datenbank">echt bis ${S.realUntil[lg]}. Spieltag</span>` : ''}</div>${tableHTML(lg)}</div>
      <div class="card"><h3>Spieltag</h3><div class="mdsel"><button data-a="md:${md - 1}" ${md <= 1 ? 'disabled' : ''}>‹</button><select id="mdSel">${S.fix[lg].map((_, i) => `<option value="${i + 1}"${i + 1 === md ? ' selected' : ''}>${i + 1}. Spieltag</option>`).join('')}</select><button data-a="md:${md + 1}" ${md >= nMd ? 'disabled' : ''}>›</button></div>
      ${games.map(m => matchHTML(m)).join('')}${c.note ? `<p class="meta" style="margin-top:10px">${esc(c.note)}</p>` : ''}</div></div>`;
  }
  function pageCup() {
    const cup = S.cup;
    const rounds = Engine.CUP_ROUNDS.filter(r => cup.rounds[r]).reverse();
    return `<div class="card"><div class="hd"><div><div class="meta">Saison ${Engine.seasonLabel(S.year)} · ${cup.teams.length} Teilnehmer${cup.bye.length ? ` · ${cup.bye.length} Freilose` : ''}</div><h2>${esc(cup.name)}</h2></div>${S.realCup && S.year === S.start ? `<span class="pill gold">echt bis ${esc(Engine.CUP_NAMES[S.realCup])}</span>` : ''}${cup.winner ? `<span class="pill gold">Pokalsieger: ${esc(C(cup.winner).name)}</span>` : ''}</div>
      <p class="meta">Startplätze: alle Vereine der Bundesliga und 2. Bundesliga, die vier Besten der 3. Liga und die Landespokalsieger (bis die Landespokale in der Datenbank sind, werden sie unter den Vereinen der 3. Liga und Regionalligen je Landesverband ausgelost). Zweite Mannschaften sind nicht startberechtigt, der klassentiefere Verein hat Heimrecht.</p>
      ${!rounds.length ? '' : ''}<details style="margin:6px 0 10px"><summary class="meta" style="cursor:pointer">Landespokalsieger (${Object.keys(cup.lp || {}).length})</summary><div style="margin-top:6px">${Object.entries(cup.lp || {}).sort((a, b) => a[1].localeCompare(b[1])).map(([id, lv]) => `<div class="match" style="grid-template-columns:170px 1fr"><span class="meta">${esc(lv)}</span>${tl(id)}</div>`).join('')}</div></details>
      ${rounds.length ? rounds.map(r => `<div class="cuprd"><h3>${Engine.CUP_NAMES[r]}</h3>${cup.rounds[r].map(m => matchHTML(m)).join('')}</div>`).join('') : `<div class="empty">Die 1. Runde wird zu Saisonbeginn ausgelost.</div>`}</div>`;
  }
  function leagueOf(id) { return L().find(l => S.leagues[l.id].includes(id)); }
  function pageClubs() {
    const q = (view.q || '').toLowerCase();
    const list = DB.clubs.concat(DB.intl || []).filter(c => !q || [c.name, c.short, c.city, c.official, c.id].join(' ').toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name, 'de'));
    return `<div class="card"><div class="hd"><div><div class="meta">${DB.clubs.length} deutsche und ${(DB.intl || []).length} internationale Vereine in der Datenbank · Stand ${esc(DB.meta.built)}</div><h2>Vereine</h2></div><input id="q" class="search" placeholder="Suchen …" value="${esc(view.q || '')}"></div>
      <div class="scroll"><table><thead><tr><th class="l">Verein</th><th class="l hide-s">Ort</th><th class="l hide-s">Landesverband</th><th>Gegr.</th><th class="l">Liga ${Engine.seasonLabel(S.year)}</th></tr></thead><tbody>
      ${list.map(c => { const l = leagueOf(c.id); return `<tr><td class="l">${tl(c.id)}</td><td class="l hide-s">${esc(c.city || '')}</td><td class="l hide-s">${esc(c.lv || c.country)}</td><td>${esc(c.founded || '')}</td><td class="l">${l ? esc(l.name) : c.intl ? `<span class="meta">${esc(euIds().filter(x => EU(x).teams.includes(c.id)).map(euName).join(', ') || 'international')}</span>` : '<span class="meta">–</span>'}</td></tr>`; }).join('') || '<tr><td colspan="5" class="empty">Kein Verein gefunden.</td></tr>'}</tbody></table></div></div>`;
  }
  function pageClub() {
    const id = view.id, c = C(id), l = leagueOf(id);
    const pos = l ? Engine.table(DB, S, l.id).findIndex(r => r.id === id) + 1 : 0;
    const titles = {};
    S.hist.forEach(h => { L().forEach(lg => { if (h.champ[lg.id] === id) (titles['Meister ' + lg.name] = titles['Meister ' + lg.name] || []).push(h.label); }); if (h.cup === id) (titles['DFB-Pokal'] = titles['DFB-Pokal'] || []).push(h.label); if (h.euro) Object.entries(h.euro).forEach(([k, x]) => { if (x.w === id) (titles[euCompName(k)] = titles[euCompName(k)] || []).push(h.label); }); });
    const euroCareer = S.hist.flatMap(h => h.euro ? Object.entries(h.euro).map(([k, x]) => { const t = (x.t || []).find(y => y[0] === id); return t ? { h, k, r: t[1] } : null; }).filter(Boolean) : []).reverse();
    const euG = euIds().flatMap(k => { const E = EU(k), out = []; E.fix.forEach((md, i) => md.forEach(([h, a], j) => { if (h === id || a === id) out.push({ k, lab: `${i + 1}. Spieltag Ligaphase`, m: E.res[i][j] || { h, a, gh: '–', ga: '–' } }); }));
      Engine.EURO_ROUNDS.forEach(r => (E.ko[r] || []).forEach(t => { if (t.a === id || t.b === id) (t.legs || []).forEach((m, i) => out.push({ k, lab: RD[r] + (r === 'F' ? '' : i ? ', Rückspiel' : ', Hinspiel'), m })); })); return out; });
    const career = S.hist.map(h => { for (const [lg, rows] of Object.entries(h.tables)) { const i = rows.findIndex(r => r[0] === id); if (i >= 0) { const r = rows[i]; return { h, lg, pos: i + 1, r }; } } return null; }).filter(Boolean).reverse();
    const mine = l ? S.fix[l.id].map((md, i) => { const k = md.findIndex(([h, a]) => h === id || a === id); return k < 0 ? null : { i, m: S.res[l.id][i][k] || { h: md[k][0], a: md[k][1], gh: '–', ga: '–' } }; }).filter(Boolean) : [];
    const cupG = S.cup ? Engine.CUP_ROUNDS.flatMap(r => (S.cup.rounds[r] || []).filter(m => m.h === id || m.a === id).map(m => ({ r, m }))) : [];
    const f = (k, v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : '';
    return `<div class="card"><div class="hero">${badge(id)}<div><div class="meta">${c.intl ? esc(c.country) : esc(c.city) + ' · ' + esc(c.lv)}${c.reserveOf ? ` · Zweite Mannschaft von ${tl(c.reserveOf)}` : ''}</div><h2>${esc(c.name)}</h2></div></div>
      <div class="kpis"><div class="kpi"><b>${l ? esc(l.name) : c.intl ? esc(c.country) : '–'}</b><span>${c.intl ? 'Land' : 'Liga ' + Engine.seasonLabel(S.year)}</span></div><div class="kpi"><b>${pos ? pos + '.' : c.intl ? esc(euIds().filter(x => EU(x).teams.includes(id)).map(x => SH(id) && euName(x)).join(', ') || '–') : '–'}</b><span>${c.intl ? 'Europapokal ' + Engine.seasonLabel(S.year) : 'Tabellenplatz'}</span></div><div class="kpi"><b>${Object.values(titles).flat().length}</b><span>Titel im Spiel</span></div><div class="kpi"><b>${S.str[id] != null ? Math.round(S.str[id]) : '–'}</b><span>Stärke</span></div></div>
      <dl class="facts">${f('Offizieller Name', esc(c.official))}${f('Gegründet', esc(c.fdate || c.founded || ''))}${f('Vereinsfarben', esc(c.colors))}${f('Stadion', esc(c.stadium))}${f('Status', esc(c.status))}${f('Bemerkung', esc(c.note))}${f('Quelle', esc(c.source))}</dl></div>
      <div class="grid"><div class="card"><h3>Spiele ${Engine.seasonLabel(S.year)}</h3>${mine.map(x => `<div class="meta">${x.i + 1}. Spieltag</div>${matchHTML(x.m)}`).join('') || (c.intl ? '' : '<div class="empty">–</div>')}${cupG.length ? `<h3 style="margin-top:12px">DFB-Pokal</h3>${cupG.map(x => `<div class="meta">${Engine.CUP_NAMES[x.r]}</div>${matchHTML(x.m)}`).join('')}` : ''}${euG.length ? `<h3 style="margin-top:${c.intl ? 0 : 12}px">${esc(euName(euG[0].k))}</h3>${euG.map(x => `<div class="meta">${esc(x.lab)}</div>${matchHTML(x.m)}`).join('')}` : ''}</div>
      <div><div class="card"><h3>Titel</h3>${Object.keys(titles).length ? `<dl class="facts">${Object.entries(titles).map(([k, v]) => `<dt>${esc(k)}</dt><dd><b>${v.length}×</b> <span class="meta">${v.join(', ')}</span></dd>`).join('')}</dl>` : '<div class="empty">Noch keine Titel im Spiel gewonnen.</div>'}</div>
      ${euroCareer.length ? `<div class="card"><h3>Europapokal</h3><table><thead><tr><th class="l">Saison</th><th class="l">Wettbewerb</th><th class="l">erreicht</th></tr></thead><tbody>${euroCareer.map(x => `<tr><td class="l">${esc(x.h.label)}</td><td class="l">${esc(euCompName(x.k))}</td><td class="l"><b>${esc(RD[x.r])}</b>${x.r === 'W' ? ' 🏆' : ''}</td></tr>`).join('')}</tbody></table></div>` : ''}
      <div class="card"><h3>Saisonverlauf</h3>${c.intl ? '<div class="empty">Ausländischer Verein – spielt im Spiel nur im Europapokal.</div>' : career.length ? `<table><thead><tr><th class="l">Saison</th><th class="l">Liga</th><th>Platz</th><th>Pkt</th><th>Tore</th></tr></thead><tbody>${career.map(x => `<tr><td class="l">${esc(x.h.label)}</td><td class="l">${esc(DB._comp[x.lg].name)}</td><td><b>${x.pos}.</b>${x.pos === 1 ? ' 🏆' : ''}</td><td>${x.r[1]}</td><td>${x.r[5]}:${x.r[6]}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">Noch keine abgeschlossene Saison.</div>'}</div></div></div>`;
  }
  function pageHist() {
    if (!S.hist.length) return `<div class="card"><h2>Historie</h2><div class="empty">Noch keine Saison abgeschlossen.</div></div>`;
    const cnt = {}; S.hist.forEach(h => L().forEach(l => { const k = l.id + '|' + h.champ[l.id]; cnt[k] = (cnt[k] || 0) + 1; }));
    const cupC = {}; S.hist.forEach(h => { if (h.cup) cupC[h.cup] = (cupC[h.cup] || 0) + 1; });
    const rek = lg => Object.entries(cnt).filter(([k]) => k.startsWith(lg + '|')).map(([k, v]) => [k.split('|')[1], v]).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const list = arr => arr.map(([id, n], i) => `<div class="match" style="grid-template-columns:24px 1fr 40px"><b>${i + 1}.</b>${tl(id)}<b style="text-align:right">${n}×</b></div>`).join('');
    const top = levels().filter(g => g.length === 1).map(g => g[0]), grp = levels().filter(g => g.length > 1);
    return `<div class="card"><h2>Historie</h2><div class="scroll"><table><thead><tr><th class="l">Saison</th>${top.map(l => `<th class="l">${esc(l.name)}</th>`).join('')}<th class="l">DFB-Pokal</th></tr></thead><tbody>
      ${S.hist.slice().reverse().map(h => `<tr><td class="l"><b>${esc(h.label)}</b></td>${top.map(l => `<td class="l">${tl(h.champ[l.id], true)}</td>`).join('')}<td class="l">${h.cup ? tl(h.cup, true) : '–'}</td></tr>`).join('')}</tbody></table></div></div>
      ${grp.map(g => `<div class="card"><h3>Meister der ${esc(groupName(g))}</h3><div class="scroll"><table><thead><tr><th class="l">Saison</th>${g.map(l => `<th class="l">${esc(shortLg(l.name))}</th>`).join('')}</tr></thead><tbody>
      ${S.hist.slice().reverse().map(h => `<tr><td class="l"><b>${esc(h.label)}</b></td>${g.map(l => `<td class="l">${h.champ[l.id] ? tl(h.champ[l.id], true) : '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`).join('')}
      ${S.hist.some(h => h.euro) ? `<div class="card"><h3>Europapokalsieger</h3><div class="scroll"><table><thead><tr><th class="l">Saison</th>${Object.keys(S.hist.find(h => h.euro).euro).map(k => `<th class="l">${esc(euCompName(k))}</th>`).join('')}</tr></thead><tbody>
      ${S.hist.filter(h => h.euro).reverse().map(h => `<tr><td class="l"><b>${esc(h.label)}</b></td>${Object.values(h.euro).map(x => `<td class="l${x.w && !C(x.w).intl ? ' de' : ''}">${x.w ? tl(x.w, true) : '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>` : ''}
      <div class="grid">${L().map(l => `<div class="card"><h3>Rekordmeister ${esc(l.name)}</h3>${list(rek(l.id))}</div>`).join('')}<div class="card"><h3>Rekord-Pokalsieger</h3>${list(Object.entries(cupC).sort((a, b) => b[1] - a[1]).slice(0, 5))}</div>${euRek()}</div>`;
  }

  function euRek() { const cnt = {}; S.hist.forEach(h => h.euro && Object.entries(h.euro).forEach(([k, x]) => { if (x.w) { cnt[k] = cnt[k] || {}; cnt[k][x.w] = (cnt[k][x.w] || 0) + 1; } }));
    return Object.entries(cnt).map(([k, m]) => `<div class="card"><h3>Rekordsieger ${esc(euCompName(k))}</h3>${Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n], i) => `<div class="match" style="grid-template-columns:24px 1fr 40px"><b>${i + 1}.</b>${tl(id)}<b style="text-align:right">${n}×</b></div>`).join('')}</div>`).join(''); }
  // ---------- Rendern & Aktionen ----------
  function render() {
    header();
    const p = view.p;
    $('main').innerHTML = p === 'lg' ? pageLeague() : p === 'cup' && S.cup ? pageCup() : p === 'eu' && S.euro ? pageEuro() : p === 'clubs' ? pageClubs() : p === 'club' ? pageClub() : p === 'hist' ? pageHist() : pageHome();
    const ms = $('mdSel'); if (ms) ms.onchange = () => { view.md = +ms.value; render(); };
    const es = $('emdSel'); if (es) es.onchange = () => { view.emd = +es.value; render(); };
    const q = $('q'); if (q) { q.oninput = () => { view.q = q.value; const pos = q.selectionStart; render(); const n = $('q'); n.focus(); n.setSelectionRange(pos, pos); }; }
  }
  function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }
  function act(a) {
    const [k, v] = a.split(/:(.*)/s);
    if (k !== 'new') confirmNew = false;
    if (k === 'home' || k === 'clubs' || k === 'hist' || k === 'cup') view = { p: k, q: view.q };
    else if (k === 'lg') view = { p: 'lg', lg: v };
    else if (k === 'grp') view = { p: 'lg', lg: levels().find(g => g[0].level === +v)[0].id };
    else if (k === 'md') view.md = +v;
    else if (k === 'eu') view = { p: 'eu', ec: v || view.ec };
    else if (k === 'emd') view.emd = +v;
    else if (k === 'club') { view = { p: 'club', id: v }; window.scrollTo(0, 0); }
    if (k === 'step' || k === 'season' || k === 'new') S.intro = false;
    if (k === 'step') { const y = S.year; const e = Engine.step(DB, S); save(); if (S.year !== y) { toast(`Saison ${Engine.seasonLabel(y)} beendet`); view = { p: 'home' }; } else if (view.p === 'lg') view.md = null; else if (view.p === 'eu') view.emd = null; }
    else if (k === 'season') { const y = S.year; Engine.playSeason(DB, S); save(); toast(`Saison ${Engine.seasonLabel(y)} beendet`); view = { p: 'home' }; }
    else if (k === 'new') { if (!confirmNew) { confirmNew = true; header(); setTimeout(() => { if (confirmNew) { confirmNew = false; header(); } }, 4000); return; } confirmNew = false; S = Engine.newGame(DB); S.intro = true; save(); view = { p: 'home' }; toast('Neues Spiel gestartet'); }
    render();
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) act(b.dataset.a); });
  S = load(); if (!S) { S = Engine.newGame(DB); S.intro = true; }
  save(); render();
})();
