// VIS-05G: folds the phone measurement into one HTML file that opens without a server (also from a phone's download folder).
//   EEN=1 npx vite build -c vite.meting.config.ts [--outDir DIR] && node scripts/meting-los.mjs [DIR] [OUT.html]
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
const [dir = 'dist-meting-los', out = 'dist-meting-los/telefoonmeting.html'] = process.argv.slice(2), read = (p) => readFileSync(`${dir}/${p.replace(/^\.\//, '')}`, 'utf8');
let html = read('meting.html');
html = html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_, p) => `<style>${read(p).replaceAll('</style', '<\\/style')}</style>`);
html = html.replace(/<link rel="icon"[^>]*>/, '');
let js = ''; html = html.replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g, (_, p) => { js += read(p); return ''; });
if (!js) throw new Error('geen script gevonden');
if (/\bimport\s*\(\s*["'`]\.|from\s*["']\.\//.test(js.slice(0, 2000))) throw new Error('het script is niet uit één stuk');
html = html.replace('</body>', () => `<script type="module">${js.replaceAll('</script', '<\\/script').replaceAll('<!--', '<\\!--')}</script></body>`);
const left = [...html.matchAll(/["'(]\.?\/?(assets\/[\w.-]+)["')]/g)].map((m) => m[1]).filter((p) => !/\.js$/.test(p));
writeFileSync(out, html); console.log(out, `${(statSync(out).size / 1e6).toFixed(1)} MB`, left.length ? `verwijst nog naar ${[...new Set(left)].slice(0, 6).join(', ')}` : 'zonder losse bestanden', readdirSync(`${dir}/assets`).length, 'bestanden in de map');
