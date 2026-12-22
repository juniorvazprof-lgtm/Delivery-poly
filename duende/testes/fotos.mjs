// Uso: node testes/fotos.mjs pasta [minis]
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire('/')('playwright'); const pasta = process.argv[2], url = new URL('../index.html', import.meta.url).href;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const abre = async (w, h, o = {}) => { const c = await b.newContext({ viewport: { width: w, height: h }, ...o }); await c.addInitScript('globalThis.__TESTE__=1'); const p = await c.newPage(); p.on('pageerror', e => console.log('ERRO', e.message)); p.on('console', m => m.type() === 'error' && console.log('console:', m.text().slice(0, 400))); await p.goto(url); await p.waitForFunction('globalThis.jogo', null, { timeout: 40000 }); return p; };
// Coloca Pipo numa ilha, congela o relógio próprio e desenha n quadros.
const cena = (p, f, i, t = 0, extra = '') => p.evaluate(([f, i, t, extra]) => { if (jogo.modo !== 'jogo' || jogo.INFO.indexOf(jogo.cena.G.M) !== f) jogo.comeca(f); jogo.modo = 'foto'; jogo.cena.fixo = 1; const M = jogo.INFO[f], pl = M.pl[i], st = jogo.st, q = st.p; Object.assign(q, { x: pl.x, y: pl.y, s: pl.s - pl.l / 2 + 1.6, g: i, dir: 0, imune: 0, vx: 0, vs: 0 }); st.t = 5 + t; document.querySelector('#faixa').classList.remove('ve'); eval(extra); for (let k = 0; k < 14; k++) jogo.cena.quadro(st, .12); return jogo.cena.info(); }, [f, i, t, extra]);
export { b, abre, cena, pasta, url };
if (process.argv[3] === 'minis') {
  const p = await abre(480, 270); await p.addStyleTag({ content: '#hud,#menu,#faixa,#carga{display:none!important}' }); const r = [];
  for (const [f, i] of [[0, 4], [1, 10], [2, 1], [3, 6]]) { await cena(p, f, i, 0); r.push('data:image/jpeg;base64,' + (await p.screenshot({ type: 'jpeg', quality: 72 })).toString('base64')); }
  fs.writeFileSync(fileURLToPath(new URL('../src/miniaturas.js', import.meta.url)), '// Gerado por testes/fotos.mjs. Não editar à mão.\nexport const MINIS = ' + JSON.stringify(r) + ';\n'); await b.close();
} else if (process.argv[1].endsWith('fotos.mjs') && process.argv[3]) { const p = await abre(+process.argv[5] || 960, +process.argv[6] || 540), [f, is] = [+process.argv[3], process.argv[4].split(',').map(Number)]; for (const i of is) { console.log(i, JSON.stringify(await cena(p, f, i))); await p.screenshot({ path: `${pasta}/f${f}_${i}.jpg`, type: 'jpeg', quality: 80 }); } await b.close(); }
