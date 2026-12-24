// Gera index.html: um arquivo só, sem nada externo.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { build } from 'esbuild';
const R = path.dirname(path.dirname(fileURLToPath(import.meta.url))), le = f => fs.readFileSync(path.join(R, f), 'utf8');
const js = (await build({ entryPoints: [path.join(R, 'src/main.js')], bundle: true, format: 'esm', minify: true, write: false, charset: 'utf8', target: 'es2021', legalComments: 'inline' })).outputFiles[0].text;
const fonte = (nome, arq, peso) => `@font-face{font-family:'${nome}';font-weight:${peso};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(R, 'node_modules/@fontsource', arq)).toString('base64')}) format('woff2')}`;
const css = fonte('Cinzel', 'cinzel/files/cinzel-latin-700-normal.woff2', '600 700') + fonte('Alegreya Sans', 'alegreya-sans/files/alegreya-sans-latin-500-normal.woff2', '400 700') + le('src/estilo.css');
const html = le('src/pagina.html').replace('/*CSS*/', () => css).replace('/*JS*/', () => js.replaceAll('</script', '<\\/script')); fs.writeFileSync(path.join(R, 'index.html'), html); console.log('index.html', (html.length / 1048576).toFixed(2), 'MB');
