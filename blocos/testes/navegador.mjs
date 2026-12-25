// Joga pelo toque num navegador de verdade e tira fotos. node testes/navegador.mjs <pasta> [deitado|pe|pc] [construir|passeio]
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , dir, qual = 'deitado', parte = 'tudo'] = process.argv, raiz = path.resolve(import.meta.dirname, '..');
fs.mkdirSync(dir, { recursive: true });
const TIPO = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const sv = http.createServer((q, r) => { const f = path.join(raiz, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TIPO[path.extname(f)] || 'text/plain' }); r.end(d); }); }).listen(0);
const [w, h] = { deitado: [753, 290], pe: [390, 844], pc: [1280, 720] }[qual], pc = qual === 'pc';
const nav = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const cx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +process.env.NITIDO || 1, hasTouch: !pc, isMobile: !pc });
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
if (parte === 'passeio') { /* só anda pelo mapa */ } else if (!pc) {
  const sobe = Math.max(36, Math.min(62, h * .13));
  // 1. arrasta a tábua da barra até a beira da ponte, sobre a água
  const [bx, by] = await centro('#barra button:nth-child(1)'), alvo = [27, 4, 23];
  const [ax, ay] = await ponto(27.5, 4.5, 23.5);
  await dedo('touchStart', [[bx, by, 1]]);
  for (let k = 1; k <= 12; k++) { await dedo('touchMove', [[bx + (ax - bx) * k / 12, by + (ay + sobe - by) * k / 12, 1]]); if (k % 4 === 0) await quieto(2); }
  await quieto(8); await foto('2-arrasta');
  const viu = await pg.evaluate(() => jogo.G.alvo); await dedo('touchEnd', []); await quieto(3);
  ok(String(viu) === String(alvo) && await bloco(...alvo) === 4, `tábua continua a ponte (mirou ${viu})`);
  ok(await pg.evaluate(() => jogo.bolsa.tabua) === 199, 'gastou uma tábua');
  // 2. dedo torto: quase uma casa para o lado, ainda segue a linha
  await pg.waitForTimeout(1200); const [cx2, cy2] = await ponto(28.5, 4.5, 23.5);
  await dedo('touchStart', [[cx2 + 9, cy2 + 8, 1]]); await quieto(6); await dedo('touchEnd', []); await quieto(3);
  ok(await bloco(28, 4, 23) === 4, 'toque torto segue a linha');
  // 3. voltar à barra cancela
  await dedo('touchStart', [[ax, ay, 1]]); await quieto(3); await dedo('touchMove', [[bx, by, 1]]); await quieto(4); await dedo('touchEnd', []); await quieto(2);
  ok(await pg.evaluate(() => jogo.bolsa.tabua) === 198, 'levar de volta à barra cancela');
  // 4. desfazer
  await pg.tap('#desfaz'); await quieto(3); ok(await bloco(28, 4, 23) !== 4 && await pg.evaluate(() => jogo.bolsa.tabua) === 199, 'desfazer devolve');
  // 5. picareta: segurar o dedo quebra
  await pg.tap('#modo'); ok(await pg.evaluate(() => jogo.modo) === 'tirar', 'o botão muda para Destruir'); await pg.waitForTimeout(600); const [qx, qy] = await ponto(27.5, 5, 23.5);
  await dedo('touchStart', [[qx, qy, 1]]); await quieto(4); await foto('3-quebra'); await espera(() => !jogo.m.em(27, 4, 23) || jogo.m.em(27, 4, 23) === 14); await dedo('touchEnd', []); await quieto(2);
  ok(await bloco(27, 4, 23) === 0, 'segurar quebra');
  await pg.tap('#modo'); ok(await pg.evaluate(() => jogo.modo) === 'por', 'o mesmo botão volta para Construir');
  // 6. um arrasto levanta um cômodo; a pessoa atrás da parede continua visível
  await pg.evaluate(() => { Object.assign(jogo.h, { x: 24.5, y: 5, z: 18.5, topo: 5 }); }); await pg.waitForTimeout(1500);
  // roda: segurar, deslizar para a direção e soltar; depois tocar e escolher
  const [rx, ry] = await centro('#forma');
  await dedo('touchStart', [[rx, ry, 1]]); await dedo('touchMove', [[rx - 45, ry - 15, 1]]); await quieto(6); await foto('4-roda'); await dedo('touchEnd', []); await quieto(2);
  ok(await pg.evaluate(() => jogo.forma) === 'telhado' && await pg.evaluate(() => document.querySelector('#roda').hidden), 'segurar e deslizar escolhe na roda');
  await pg.tap('#forma'); await quieto(2); const [sx, sy] = await centro('#roda path[data-k=parede]'); await pg.touchscreen.tap(sx, sy); await quieto(2);
  ok(await pg.evaluate(() => jogo.forma) === 'parede', 'tocar na roda escolhe');
  // nenhum botão em cima do outro
  const cruza = await pg.evaluate(() => { const E = ['#vida', '#dica', '#mapa', '#menu', '#forma', '#modo', '#barra', '#alavanca'].map(q => [q, document.querySelector(q).getBoundingClientRect()]), L = []; E.forEach(([a, r], i) => { if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) L.push(a + ' fora'); E.slice(i + 1).forEach(([b, s]) => { if (r.left < s.right && s.left < r.right && r.top < s.bottom && s.top < r.bottom) L.push(a + b); }); }); return L.join(' '); });
  ok(!cruza, 'nenhum botão sobreposto ' + cruza); await pg.tap('#barra button:nth-child(3)');
  const [ix, iy] = await ponto(22.5, 5, 16.5), [fx, fy] = await ponto(26.5, 5, 19.5);
  await dedo('touchStart', [[ix, iy, 1]]); await quieto(3); for (let k = 1; k <= 8; k++) { await dedo('touchMove', [[ix + (fx - ix) * k / 8, iy + (fy - iy) * k / 8, 1]]); await quieto(1); }
  await quieto(5); await foto('4-comodo'); const antes = await pg.evaluate(() => jogo.bolsa.pedra); await dedo('touchEnd', []); await quieto(4); await pg.waitForTimeout(700);
  const usou = antes - await pg.evaluate(() => jogo.bolsa.pedra); ok(usou > 30 && await bloco(26, 7, 19) === 3 && await bloco(24, 5, 18) === 0, `um arrasto levanta um cômodo (${usou} pedras)`);
  ok(await pg.evaluate(() => jogo.cena.forca) > .8, 'parede na frente fica semi-transparente'); await foto('5-atras');
  // dois dedos movem a câmera sem construir nada
  const [mx, my] = [w / 2, h / 2]; await dedo('touchStart', [[mx - 40, my, 1]]); await dedo('touchStart', [[mx - 40, my, 1], [mx + 40, my, 2]]);
  for (let k = 1; k <= 5; k++) await dedo('touchMove', [[mx - 40 - k * 10, my, 1], [mx + 40 - k * 10, my, 2]]); await dedo('touchEnd', []); await quieto(4);
  ok(await pg.evaluate(() => jogo.cena.puxa.x) > .7 && antes - usou === await pg.evaluate(() => jogo.bolsa.pedra), 'dois dedos movem a câmera e não constroem');
  // lupa: só com ela ligada a pinça aproxima; um toque acerta de perto; desligar volta ao normal
  const abre = async () => { await dedo('touchStart', [[mx - 30, my, 1]]); await dedo('touchStart', [[mx - 30, my, 1], [mx + 30, my, 2]]); for (let k = 1; k <= 5; k++) await dedo('touchMove', [[mx - 30 - k * 9, my, 1], [mx + 30 + k * 9, my, 2]]); await dedo('touchEnd', []); await quieto(4); };
  const zoom = () => pg.evaluate(() => jogo.cena.zoomQuer);
  await abre(); ok(await zoom() === 1, 'sem a lupa a pinça não aproxima');
  await pg.tap('#lupa'); await quieto(2); await abre(); await pg.waitForTimeout(1200); ok(await zoom() < .4, `com a lupa a pinça aproxima (${(await zoom()).toFixed(2)})`); await foto('5-lupa');
  await pg.tap('#lupa'); await pg.waitForTimeout(1800); ok(await pg.evaluate(() => Math.abs(jogo.cena.zoom - 1) < .02 && jogo.cena.puxa.length() < .3), 'lupa de novo volta ao normal');
  await pg.tap('#desfaz'); await quieto(3); ok(await bloco(26, 7, 19) === 0 && await pg.evaluate(() => jogo.bolsa.pedra) === antes, 'desfazer tira o cômodo inteiro');
} else {
  const [x, y] = await ponto(27.5, 4.5, 23.5); await pg.mouse.move(x, y); await quieto(8); await foto('2-mira'); await pg.mouse.click(x, y); await quieto(3);
  ok(await bloco(27, 4, 23) === 4, 'clique coloca');
  const [a, b] = await ponto(27.5, 5, 23.5); await pg.mouse.move(a, b); await pg.mouse.down({ button: 'right' }); await espera(() => jogo.m.em(27, 4, 23) !== 4); await pg.mouse.up({ button: 'right' });
  ok(await bloco(27, 4, 23) === 0, 'botão direito quebra');
  const z0 = await pg.evaluate(() => jogo.h.z); await pg.keyboard.down('w'); await pg.waitForTimeout(700); await pg.keyboard.up('w'); ok(await pg.evaluate(() => jogo.h.z) < z0 - .5, 'W anda');
}
if (parte !== 'construir') {
const vai = async (n, x, y, z, ang = 0) => { await pg.evaluate(([x, y, z, a]) => { Object.assign(jogo.h, { x, y, z, vy: 0, topo: y, quer: a, ym: undefined }); jogo.cena.alvo.set(x, y + .6, z); }, [x, y, z, ang]); await pg.waitForTimeout(900); await foto(n); };
await vai('6-casa', 22.5, 5, 17.5); await vai('6-dentro', 22.5, 5, 11.5); ok(await pg.evaluate(() => !!jogo.m.corte), 'teto some dentro de casa');
// parede, telhado e chão sob a parede, do lado de trás
await pg.evaluate(async () => { const { casas } = await import('./jogo/formas.js'); for (const [f, a, b, v] of [['parede', [24, 5, 30], [30, 5, 35], 4], ['telhado', [23, 8, 29], [31, 8, 36], 8]]) for (const c of casas(f, a, b, 3).L) jogo.m.muda(...c, v); jogo.m.muda(27, 5, 35, 0); jogo.m.muda(27, 6, 35, 0); jogo.m.muda(25, 6, 35, 9); jogo.m.muda(29, 6, 35, 9); jogo.cena.suja(27, 32, 10); });
await vai('7-obra', 27.5, 5, 38.5); await vai('7-tras', 27.5, 5, 28.6); ok(await pg.evaluate(() => jogo.cena.forca) > .8, 'casa construída fica semi-transparente com a pessoa atrás');
await vai('7-mina', 25.5, 5, 36.5, -1.5); await vai('8-fundo', 13.5, 5, 36.5); await vai('9-cachoeira', 13.5, 6, 28.5);
await pg.tap?.('#girar').catch(() => pg.click('#girar')); await pg.waitForTimeout(900); await foto('a-girou');
await pg.evaluate(() => document.querySelector('#pausa').click()); await quieto(2); await foto('b-pausa');
await pg.waitForTimeout(300); await pg.evaluate(() => document.querySelector('#segue').click()); await pg.waitForTimeout(1800);
}
await pg.waitForTimeout(1800); const n = await pg.evaluate(() => jogo.bolsa.pedra); await pg.reload(); await pg.waitForFunction(() => window.jogo); ok(await pg.evaluate(() => jogo.bolsa.pedra) === n, 'reabrir mantém a mochila');
console.log('FALHAS:', falhas, qual); await nav.close(); sv.close();
