// Gera index.html: um arquivo só, que abre com dois cliques e pode ser hospedado em qualquer lugar.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { build } from 'esbuild';
const R = path.dirname(path.dirname(fileURLToPath(import.meta.url))), le = f => fs.readFileSync(path.join(R, f), 'utf8');
if (!fs.existsSync(path.join(R, 'src/miniaturas.js'))) fs.writeFileSync(path.join(R, 'src/miniaturas.js'), 'export const MINIS = [];\n');
if (!fs.existsSync(path.join(R, 'src/quadros.js'))) fs.writeFileSync(path.join(R, 'src/quadros.js'), 'export const QUADROS = {};\n');
const js = (await build({ entryPoints: [path.join(R, 'src/main.js')], bundle: true, format: 'esm', minify: true, write: false, charset: 'utf8', target: 'es2021', legalComments: 'inline' })).outputFiles[0].text;
const fonte = (nome, arq, peso) => `@font-face{font-family:'${nome}';font-weight:${peso};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(R, 'node_modules/@fontsource', arq)).toString('base64')}) format('woff2')}`;
const css = fonte('Lilita One', 'lilita-one/files/lilita-one-latin-400-normal.woff2', 400) + fonte('Nunito', 'nunito/files/nunito-latin-700-normal.woff2', 700) + fonte('Nunito', 'nunito/files/nunito-latin-800-normal.woff2', 800) + le('src/estilo.css');
const html = le('src/pagina.html').replace('/*CSS*/', () => css).replace('/*JS*/', () => js.replaceAll('</script', '<\\/script'));
fs.writeFileSync(path.join(R, 'index.html'), html); console.log('index.html', (html.length / 1048576).toFixed(2), 'MB');
