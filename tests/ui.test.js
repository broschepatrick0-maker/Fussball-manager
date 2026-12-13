// Oberflächentest im Browser: lädt dist/index.html, klickt alle Seiten, spielt 3 Saisons, prüft auf JS-Fehler.
// Aufruf: node tests/ui.test.js [screenshot-ordner]
const { chromium } = require('playwright');
(async () => {
  const shots = process.argv[2]; const b = await chromium.launch(); let fail = 0;
  for (const vp of [{ width: 1200, height: 900 }, { width: 390, height: 800 }]) {
    const p = await b.newPage({ viewport: vp }); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + require('path').resolve(__dirname, '../dist/index.html')); await p.waitForTimeout(300);
    const snap = async n => { if (shots) await p.screenshot({ path: `${shots}/${vp.width}-${n}.png`, fullPage: true }); };
    await snap('1-start');
    for (let i = 0; i < 3; i++) await p.click('[data-a="step"]');
    await snap('2-nach3');
    const tabs = await p.$$eval('#tabs button', bs => bs.map(b => b.dataset.a));
    for (const t of tabs) { await p.click(`#tabs [data-a="${t}"]`); await p.waitForTimeout(50); await snap('tab-' + t.replace(':', '_')); }
    await p.click('#tabs [data-a="lg:BL1"]'); await p.click('table .tl'); await snap('club');
    for (let i = 0; i < 3; i++) await p.click('[data-a="season"]');
    await snap('3-nach3saisons');
    await p.click('#tabs [data-a="hist"]'); await snap('hist');
    await p.click('#tabs [data-a="clubs"]'); await p.fill('#q', 'bor'); await snap('suche');
    // Neuladen: Spielstand muss bleiben
    const y = await p.textContent('#seasonLbl'); await p.reload(); await p.waitForTimeout(200);
    if ((await p.textContent('#seasonLbl')) !== y) { fail++; console.log('Spielstand nicht gespeichert'); }
    if (errs.length) { fail++; console.log(vp.width, 'JS-Fehler:', errs.slice(0, 5)); }
    await p.close();
  }
  await b.close(); console.log(fail ? `❌ ${fail} Fehler` : '✅ Oberfläche ok'); process.exit(fail ? 1 : 0);
})();
