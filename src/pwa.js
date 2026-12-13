// Installierbare App (GitHub Pages): Service Worker nur über http(s).
// Beim Start und bei jeder Rückkehr in die App wird nach einer neuen Fassung gesucht; ist eine da, lädt die App einmal neu.
(() => {
  if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
  let reg = null, reloaded = false; const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || reloaded) return; reloaded = true; location.reload(); });
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; r.update().catch(() => { }); }).catch(() => { }));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && reg) reg.update().catch(() => { }); });
})();
