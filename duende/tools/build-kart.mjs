// Gera kart/index.html (hospedar com musica/fabrica.mp3 ao lado) e kart/kart-completo.html (arquivo único, com a trilha).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { build } from 'esbuild';
const R = path.dirname(path.dirname(fileURLToPath(import.meta.url))), le = f => fs.readFileSync(path.join(R, f), 'utf8');
const js = (await build({ entryPoints: [path.join(R, 'kart/src/main.js')], bundle: true, format: 'esm', minify: true, write: false, charset: 'utf8', target: 'es2021', legalComments: 'inline' })).outputFiles[0].text;
const fonte = (nome, arq, peso) => `@font-face{font-family:'${nome}';font-weight:${peso};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(R, 'node_modules/@fontsource', arq)).toString('base64')}) format('woff2')}`;
const css = fonte('Lilita One', 'lilita-one/files/lilita-one-latin-400-normal.woff2', 400) + fonte('Nunito', 'nunito/files/nunito-latin-800-normal.woff2', 800) + le('kart/src/estilo.css');
const html = le('kart/src/pagina.html').replace('/*CSS*/', () => css).replace('/*JS*/', () => js.replaceAll('</script', '<\\/script')); fs.writeFileSync(path.join(R, 'kart/index.html'), html);
const k = html.lastIndexOf('<script type="module"'), tudo = html.slice(0, k) + `<script type="text/plain" id="mus-fabrica">${fs.readFileSync(path.join(R, 'musica/fabrica.mp3')).toString('base64')}</script>\n` + html.slice(k); fs.writeFileSync(path.join(R, 'kart/kart-completo.html'), tudo);
console.log('kart/index.html', (html.length / 1048576).toFixed(2), 'MB; kart-completo.html', (tudo.length / 1048576).toFixed(2), 'MB');
