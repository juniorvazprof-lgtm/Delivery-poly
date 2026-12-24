// Joga pelo toque num navegador de verdade e tira fotos. node testes/navegador.mjs <pasta> [deitado|pe|pc]
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , dir, qual = 'deitado'] = process.argv, raiz = path.resolve(import.meta.dirname, '..');
fs.mkdirSync(dir, { recursive: true });
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const sv = http.createServer((q, r) => { const f = path.join(raiz, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TIPO[path.extname(f)] || 'text/plain' }); r.end(d); }); }).listen(0);
const [w, h] = { deitado: [844, 390], pe: [390, 844], pc: [1280, 720] }[qual], pc = qual === 'pc';
const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const cx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: pc ? 1 : 2, hasTouch: !pc, isMobile: !pc });
const pg = await cx.newPage(); let falhas = 0;
const ok = (v, t) => { if (!v) falhas++; console.log(v ? '  ok ' : 'FALHA', qual, t); };
pg.on('pageerror', e => ok(false, 'erro: ' + e.message)); pg.on('console', c => { if (c.type() === 'error' && !/ERR_|Failed to load/.test(c.text())) ok(false, c.text()); });
await pg.route(/fonts\./, r => r.abort());
await pg.goto(`http://localhost:${sv.address().port}/`);
await pg.waitForFunction(() => window.jogo && document.querySelector('#carga.foi'), null, { timeout: 30000 }); await pg.waitForTimeout(900);
const foto = n => pg.screenshot({ path: `${dir}/${qual}-${n}.png` });
await foto('1-comeco');
const cdp = await cx.newCDPSession(pg);
const dedo = (t, L) => cdp.send('Input.dispatchTouchEvent', { type: t, touchPoints: L.map(([x, y, id]) => ({ x, y, id })) });
const ponto = (x, y, z) => pg.evaluate(([x, y, z]) => jogo.cena.ponto(x, y, z), [x, y, z]);
const bloco = (x, y, z) => pg.evaluate(([x, y, z]) => jogo.m.em(x, y, z), [x, y, z]);
const centro = s => pg.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s);
const espera = f => pg.waitForFunction(f, null, { timeout: 8000 }).catch(() => {});
const quieto = (n = 6) => pg.evaluate(n => new Promise(r => { const f = () => n-- ? requestAnimationFrame(f) : r(); f(); }), n);
if (!pc) {
  // 1. arrasta a tábua da barra até a beira da ponte, sobre a água
  const [bx, by] = await centro('#barra button:nth-child(2)'), alvo = [27, 4, 23];
  const [ax, ay] = await ponto(27.5, 4.5, 23.5);
  await dedo('touchStart', [[bx, by, 1]]);
  for (let k = 1; k <= 12; k++) { await dedo('touchMove', [[bx + (ax - bx) * k / 12, by + (ay + 62 - by) * k / 12, 1]]); if (k % 4 === 0) await quieto(2); }
  await quieto(8); await foto('2-arrasta');
  const viu = await pg.evaluate(() => jogo.G.alvo); await dedo('touchEnd', []); await quieto(3);
  ok(String(viu) === String(alvo) && await bloco(...alvo) === 4, `tábua continua a ponte (mirou ${viu})`);
  ok(await pg.evaluate(() => jogo.bolsa.tabua) === 23, 'gastou uma tábua');
  // 2. dedo torto: quase uma casa para o lado, ainda segue a linha
  await pg.waitForTimeout(1200); const [cx2, cy2] = await ponto(28.5, 4.5, 23.5);
  await dedo('touchStart', [[cx2 + 9, cy2 + 8, 1]]); await quieto(6); await dedo('touchEnd', []); await quieto(3);
  ok(await bloco(28, 4, 23) === 4, 'toque torto segue a linha');
  // 3. voltar à barra cancela
  await dedo('touchStart', [[ax, ay, 1]]); await quieto(3); await dedo('touchMove', [[bx, by, 1]]); await quieto(4); await dedo('touchEnd', []); await quieto(2);
  ok(await pg.evaluate(() => jogo.bolsa.tabua) === 22, 'levar de volta à barra cancela');
  // 4. desfazer
  await pg.tap('#desfaz'); await quieto(3); ok(await bloco(28, 4, 23) !== 4 && await pg.evaluate(() => jogo.bolsa.tabua) === 23, 'desfazer devolve');
  // 5. picareta: segurar o dedo quebra
  await pg.tap('#barra button:nth-child(1)'); await pg.waitForTimeout(600); const [qx, qy] = await ponto(27.5, 5, 23.5);
  await dedo('touchStart', [[qx, qy, 1]]); await quieto(4); await foto('3-quebra'); await espera(() => !jogo.m.em(27, 4, 23) || jogo.m.em(27, 4, 23) === 14); await dedo('touchEnd', []); await quieto(2);
  ok(await bloco(27, 4, 23) === 0, 'segurar quebra');
  // 6. andar com uma mão e colocar com a outra: ponte sozinha sobre o rio
  await pg.evaluate(() => { Object.assign(jogo.h, { x: 26.5, y: 5, z: 24.5 }); }); await pg.tap('#barra button:nth-child(4)');
  const [jx, jy] = await centro('#alavanca'), [px, py] = await centro('#colocar');
  await dedo('touchStart', [[jx, jy, 1]]); await dedo('touchMove', [[jx + 30, jy + 30, 1]]); await dedo('touchStart', [[jx + 30, jy + 30, 1], [px, py, 2]]);
  await pg.waitForTimeout(2200); await foto('4-ponte');
  const p = await pg.evaluate(() => ({ x: jogo.h.x, y: jogo.h.y, p: jogo.bolsa.pedra })); await dedo('touchEnd', []);
  ok(p.x > 28 && p.y > 4.9 && p.p < 12, `segurar Colocar e andar faz ponte (x ${p.x.toFixed(1)}, y ${p.y.toFixed(1)}, pedras ${p.p})`);
} else {
  const [x, y] = await ponto(27.5, 4.5, 23.5); await pg.mouse.move(x, y); await quieto(8); await foto('2-mira'); await pg.mouse.click(x, y); await quieto(3);
  ok(await bloco(27, 4, 23) === 4, 'clique coloca');
  const [a, b] = await ponto(27.5, 5, 23.5); await pg.mouse.move(a, b); await pg.mouse.down({ button: 'right' }); await espera(() => jogo.m.em(27, 4, 23) !== 4); await pg.mouse.up({ button: 'right' });
  ok(await bloco(27, 4, 23) === 0, 'botão direito quebra');
  const z0 = await pg.evaluate(() => jogo.h.z); await pg.keyboard.down('w'); await pg.waitForTimeout(700); await pg.keyboard.up('w'); ok(await pg.evaluate(() => jogo.h.z) < z0 - .5, 'W anda');
}
const vai = async (n, x, y, z, ang = 0) => { await pg.evaluate(([x, y, z, a]) => { Object.assign(jogo.h, { x, y, z, vy: 0, topo: y, quer: a, ym: undefined }); jogo.cena.alvo.set(x, y + .6, z); }, [x, y, z, ang]); await pg.waitForTimeout(900); await foto(n); };
await vai('5-casa', 22.5, 5, 17.5); await vai('6-dentro', 22.5, 5, 11.5); ok(await pg.evaluate(() => !!jogo.m.corte), 'teto some dentro de casa');
await vai('7-mina', 25.5, 5, 36.5, -1.5); await vai('8-fundo', 13.5, 5, 36.5); await vai('9-cachoeira', 13.5, 6, 28.5);
await pg.tap?.('#girar').catch(() => pg.click('#girar')); await pg.waitForTimeout(900); await foto('a-girou');
await pg.evaluate(() => document.querySelector('#pausa').click()); await quieto(2); await foto('b-pausa');
await pg.waitForTimeout(300); await pg.evaluate(() => document.querySelector('#segue').click()); await pg.waitForTimeout(1800);
const n = await pg.evaluate(() => jogo.bolsa.pedra); await pg.reload(); await pg.waitForFunction(() => window.jogo); ok(await pg.evaluate(() => jogo.bolsa.pedra) === n, 'reabrir mantém a mochila');
console.log('FALHAS:', falhas, qual); await nav.close(); sv.close();
