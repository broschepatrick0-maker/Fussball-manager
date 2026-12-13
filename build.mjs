// Build:
//   dist/index.html – eine Datei mit eingebetteten Daten (für die veröffentlichte Seite)
//   index.html + sw.js im Hauptverzeichnis – installierbare App über GitHub Pages (gleicher Inhalt + Manifest/Service Worker)
// Aufruf: node build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { createHash } from 'crypto';
const r = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const db = JSON.stringify(JSON.parse(r('./data/db.json')));
const js = `const DB=${db};\n${r('./src/engine.js')}\n${r('./src/ui.js')}`;
const page = (extraHead, extraJs) => r('./src/index.html').replace('<!--HEAD-->', () => extraHead).replace('/*CSS*/', () => r('./src/style.css')).replace('/*JS*/', () => (js + extraJs).replace(/<\/script/gi, '<\\/script'));
mkdirSync(new URL('./dist/', import.meta.url), { recursive: true });
const single = page('', '');
writeFileSync(new URL('./dist/index.html', import.meta.url), single);
const appHead = '<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="icons/icon-180.png">\n<link rel="icon" href="icons/icon-192.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Meisterschale">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">';
const app = page(appHead, '\n' + r('./src/pwa.js'));
const version = 'kbm-' + createHash('sha1').update(app).digest('hex').slice(0, 10);
writeFileSync(new URL('./index.html', import.meta.url), app);
writeFileSync(new URL('./sw.js', import.meta.url), r('./src/sw.template.js').replace('__VERSION__', version));
console.log(`dist/index.html · ${(single.length / 1024).toFixed(0)} KB · App ${version}`);
