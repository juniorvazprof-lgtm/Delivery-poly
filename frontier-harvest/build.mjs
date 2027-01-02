import { build } from 'esbuild'; import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist/static', { recursive: true });
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2021', loader: { '.glb': 'binary', '.webp': 'dataurl' }, write: false, legalComments: 'inline' });
const js = r.outputFiles[0].text, css = readFileSync('src/style.css', 'utf8').replace('FONTE', () => 'data:font/woff2;base64,' + readFileSync('assets/menu/barlow-condensed-600.woff2', 'base64')), html = readFileSync('src/index.html', 'utf8');
const put = (h, a, b) => h.replace('<!--CSS-->', () => a).replace('<!--JS-->', () => b);
writeFileSync('dist/frontier-harvest.html', put(html, `<style>${css}</style>`, `<script>${js.replace(/<\/script/g, '<\\/script')}</script>`));
writeFileSync('dist/static/index.html', put(html, '<link rel="stylesheet" href="style.css">', '<script src="game.js"></script>')); writeFileSync('dist/static/game.js', js); writeFileSync('dist/static/style.css', css);
console.log('dist/frontier-harvest.html', (js.length / 1e6).toFixed(1), 'MB');
