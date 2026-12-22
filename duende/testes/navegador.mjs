// Fluxo real por toque e teclado: menu, mapas, pausa, troca de mapa, ajuda, recordes.
import { b, abre, pasta } from './fotos.mjs'; import assert from 'node:assert/strict';
const qual = process.argv[3], foto = (p, n) => p.screenshot({ path: `${pasta}/n_${qual}_${n}.jpg`, type: 'jpeg', quality: 80 });
const est = p => p.evaluate(() => { const s = jogo.st; return { x: s.p.x, y: s.p.y, s: s.p.s, t: s.t, modo: jogo.modo, id: jogo.cena.G.M.id }; });
const cabe = async (p, sel) => { const r = await p.evaluate(sel => { const f = []; for (const e of document.querySelectorAll(sel)) { const q = e.getBoundingClientRect(); if (!q.width) continue; if (q.left < -1 || q.top < -1 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1) f.push((e.id || e.className) + JSON.stringify(q)); } return f; }, sel); assert.deepEqual(r, [], 'fora da tela'); };
if (qual === 'pc') {
  const p = await abre(1100, 620); await p.waitForTimeout(1200); await cabe(p, '#menu button,h1,#elenco'); await foto(p, 'menu');
  // idioma, personagem e história
  assert.match(await p.textContent('h1'), /Christmas/); await p.click('[data-op=lingua]'); assert.match(await p.textContent('h1'), /Natal/); assert.equal(await p.title(), 'A Última Luz de Natal');
  for (const n of ['Cedro', 'Nevena', 'Tuco', 'Faísca']) { await p.click('[data-gira="1"]'); assert.equal(await p.textContent('#elenco b'), n); await p.waitForTimeout(250); if (n === 'Nevena') await foto(p, 'nevena'); }
  await p.click('#lore'); for (let k = 0; k < 4; k++) { assert.ok((await p.textContent('#livro p')).length > 40); assert.ok(await p.evaluate(() => document.querySelector('#livro img').naturalWidth > 0 || new Promise(r => setTimeout(() => r(document.querySelector('#livro img').naturalWidth > 0), 300)))); if (k === 3) { assert.match(await p.textContent('#livro p'), /Faísca/); await foto(p, 'livro'); } await p.click('[data-ac=viraLivro]'); } assert.equal((await est(p)).modo, 'menu');
  for (let i = 0; i < 4; i++) { await p.click(`#mapas [data-mapa="${i}"]`); await p.waitForTimeout(300); const e = await est(p); assert.equal(e.id, ['vila', 'fabrica', 'floresta', 'castelo'][i]); assert.equal(e.modo, 'jogo'); await p.keyboard.press('Escape'); assert.equal((await est(p)).modo, 'pausa'); if (i === 1) await foto(p, 'pausa'); if (i < 3) await p.click('[data-ac=menu]'); }
  assert.ok(!/undefined/.test(await p.evaluate(() => document.body.innerText)));
  await p.click('.mini [data-mapa="0"]'); assert.equal((await est(p)).id, 'vila'); assert.equal((await est(p)).modo, 'jogo');
  const a = await est(p); await p.keyboard.down('KeyW'); await p.waitForTimeout(1500); const c = await est(p); await p.keyboard.up('KeyW'); assert.ok(c.s > a.s + .5, 'andou'); await p.evaluate(() => dispatchEvent(new Event('blur')));
  await p.keyboard.press('Escape'); const t0 = (await est(p)).t; await p.waitForTimeout(400); assert.equal((await est(p)).t, t0, 'pausa congela'); await p.click('[data-ac=continua]'); await p.keyboard.press('Space'); await p.waitForTimeout(500); assert.equal((await est(p)).modo, 'jogo', 'espaço não pausa');
  // vitória grava estrelas e libera "próximo mapa" sem recarregar
  await p.evaluate(() => { globalThis.marca = 1; jogo.st.venceu = true; jogo.st.pres = [1, 1, 1]; }); await p.waitForSelector('[data-ac=prox]'); await p.click('[data-ac=prox]'); await p.waitForTimeout(300); assert.equal((await est(p)).id, 'fabrica'); assert.equal(await p.evaluate(() => globalThis.marca), 1);
  await p.keyboard.press('Escape'); await p.click('[data-ac=menu]'); await p.reload(); await p.waitForFunction('globalThis.jogo'); assert.equal(await p.locator('.mapa').first().locator('.estr.sim').count(), 2, 'estrelas salvas');
  await p.click('#ajuda'); await p.click('[data-dif="1"]'); await foto(p, 'ajuda'); await p.click('[data-ac=fecha]'); await p.click('#jogar'); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => jogo.st.maxCoracao), 6);
} else {
  const [w, h] = qual === 'pe' ? [390, 844] : [844, 390], p = await abre(w, h, { hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); await p.waitForTimeout(1200); await cabe(p, '#menu button,h1,#elenco'); await foto(p, 'menu');
  await p.tap('#ajuda'); await p.waitForTimeout(200); await foto(p, 'ajuda'); await cabe(p, '#dentro'); await p.tap('[data-ac=fecha]');
  await p.tap('#jogar'); await p.evaluate(() => { jogo.st.p.arma = 'globo'; jogo.st.p.carga = 2; }); await p.waitForTimeout(3500); await cabe(p, '#hud button,#base,#vida,#conta,#trilha'); await foto(p, 'jogo');
  const c = await p.context().newCDPSession(p), T = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts }), q = await p.locator('#aPulo').boundingBox(), P = { x: q.x + q.width / 2, y: q.y + q.height / 2, id: 2 };
  const a = await est(p); await T('touchStart', [{ x: w * .2, y: h * .75, id: 1 }]); await T('touchMove', [{ x: w * .2, y: h * .75 - 60, id: 1 }]); await p.waitForTimeout(1200); await T('touchStart', [{ x: w * .2, y: h * .75 - 60, id: 1 }, P]);
  let alto = 0; for (let i = 0; i < 8; i++) { await p.waitForTimeout(80); alto = Math.max(alto, (await est(p)).y); } await T('touchEnd', []); const d = await est(p); assert.ok(d.s > a.s + .4, 'direcional'); assert.ok(alto > .2, 'pulo com dois dedos ' + alto);
  await p.tap('#bPausa'); await p.waitForTimeout(250); await cabe(p, '#dentro'); await foto(p, 'pausa'); await p.tap('.mini [data-mapa="2"]'); await p.waitForTimeout(400); assert.equal((await est(p)).id, 'floresta');
  await p.evaluate(() => { jogo.st.venceu = true; }); await p.waitForTimeout(900); await cabe(p, '#dentro'); await foto(p, 'fim');
}
console.log(qual, 'ok'); await b.close();
