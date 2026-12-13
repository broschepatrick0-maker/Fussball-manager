// Build: eine einzige HTML-Datei (dist/index.html) aus src/ + data/db.json
// Aufruf: node build.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
const r = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const db = JSON.stringify(JSON.parse(r('./data/db.json')));
const js = `const DB=${db};\n${r('./src/engine.js')}\n${r('./src/ui.js')}`;
const html = r('./src/index.html').replace('/*CSS*/', () => r('./src/style.css')).replace('/*JS*/', () => js.replace(/<\/script/gi, '<\\/script'));
mkdirSync(new URL('./dist/', import.meta.url), { recursive: true });
writeFileSync(new URL('./dist/index.html', import.meta.url), html);
console.log(`dist/index.html · ${(html.length / 1024).toFixed(0)} KB`);
