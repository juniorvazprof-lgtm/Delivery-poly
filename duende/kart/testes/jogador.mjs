// Um jogador de teclado (só esquerda, direita, derrapar e item) corre até o pódio em cada nível, pelo mesmo caminho de código de uma pessoa.
import assert from 'node:assert/strict'; import { b, abre } from './tela.mjs';
const p = await abre(640, 360); await p.evaluate(() => { jogo.para = 1; });
for (const nivel of [0, 1, 2]) {
  if (nivel) await p.click('#dlg [data-ac=menu]'); await p.click(`[data-nivel="${nivel}"]`); await p.click('[data-ac=local]');
  const r = await p.evaluate(() => { const st = jogo.st, k = st.karts[jogo.eu], T = jogo.tecla, ini = k.pos; let giros = 0, ant = 0; for (let i = 0; i < 60 * 150 && !k.fim; i++) { const a = jogo.ponto(k.s + 6 + k.v * .45, 0), er = Math.atan2(Math.sin(Math.atan2(a.x - k.x, a.z - k.z) - k.mdir), Math.cos(Math.atan2(a.x - k.x, a.z - k.z) - k.mdir)); delete T.KeyA; delete T.KeyD; if (i % 3 === 0 || Math.abs(er) > .2) { if (er > .07) T.KeyA = 1; if (er < -.07) T.KeyD = 1; } if (k.item && !k.sorteio && i % 40 === 0) dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' })); if (k.roda && !ant) giros++; ant = k.roda; jogo.avanca(1 / 60); } return { ini, pos: k.pos, t: k.fim, giros, outros: st.karts.map(q => +(q.fim || 0).toFixed(1)) }; });
  console.log('nível', nivel, JSON.stringify(r)); assert.ok(r.t > 0, 'terminou'); await p.waitForTimeout(3800); await p.evaluate(() => jogo.avanca(1 / 60)); await p.waitForSelector('.podio'); assert.equal(await p.locator('.podio li').count(), 4);
}
await p.click('#dlg [data-ac=local]'); assert.equal(await p.evaluate(() => jogo.modo), 'corrida'); await p.keyboard.press('Escape'); assert.equal(await p.evaluate(() => jogo.modo), 'pausa'); await p.click('[data-ac=segue]'); assert.equal(await p.evaluate(() => jogo.modo), 'corrida');
await p.reload(); await p.waitForFunction('globalThis.jogo'); assert.ok(await p.evaluate(() => JSON.parse(localStorage.getItem('kart-ultima-luz')).rec > 0), 'recorde salvo');
await p.click('[data-ac=local]'); console.log('peso:', JSON.stringify(await p.evaluate(() => { jogo.palco.quadro(jogo.st, .02); return jogo.palco.info(); }))); assert.equal(p.erros.length, 0); console.log('jogador ok'); await b.close();
