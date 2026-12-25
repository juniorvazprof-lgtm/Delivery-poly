// Quanto a mira perdoa: dedo com erro sorteado em volta do lugar certo, na conta de um celular deitado.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Mundo, B, sorteio, N, H, cubo } from '../jogo/mundo.js'; import { miraPor } from '../jogo/mira.js';
const cel = 34, s = Math.SQRT1_2, sp = Math.sin(.7), cp = Math.cos(.7);
const ponto = (x, y, z) => { x -= 24; y -= 5; z -= 24; return [400 + (x * s - z * s) * cel, 200 + ((x * s + z * s) * sp - y * cp) * cel]; };
const raio = (px, py) => { const a = (px - 400) / cel, b = (py - 200) / cel, k = 40; return [[24 + a * s + b * sp * s + s * cp * k, 5 - b * cp + sp * k, 24 - a * s + b * sp * s + s * cp * k], [-s * cp, -sp, -s * cp]]; };
const ctx = (o = {}) => ({ raio, ponto, cel, folga: cel * .32, bloco: B.tabua, atual: null, ultima: null, antes: null, ocupado: () => false, ...o });
const mede = (faz, erro, n = 300) => { const r = sorteio(5); let k = 0; for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * erro; if (faz(Math.cos(a) * d, Math.sin(a) * d)) k++; } return k / n; };
test('no chão, o toque exato acerta', () => {
  const m = new Mundo(); let certo = 0, total = 0;
  for (let x = 20; x < 30; x++) for (let z = 15; z < 34; z++) { if (m.em(x, 5, z) || !cubo(m.em(x, 4, z))) continue; const [a, b] = ponto(x + .5, 5, z + .5), h = m.raio(...raio(a, b)); if (!h || h.x !== x || h.z !== z || h.y !== 4) continue; total++; if (String(miraPor(m, a, b, ctx())) === `${x},5,${z}`) certo++; }
  assert.ok(total > 60 && certo / total > .93, `${certo}/${total}`);
});
test('seguindo uma linha, perdoa o dedo torto', t => {
  const m = new Mundo(); m.muda(27, 4, 23, B.tabua); m.muda(28, 4, 23, B.tabua);
  const [a, b] = ponto(29.5, 4.5, 23.5), f = o => (dx, dy) => String(miraPor(m, a + dx, b + dy, ctx(o))) === '29,4,23';
  const com = mede(f({ ultima: [28, 4, 23], antes: [27, 4, 23] }), 20), sem = mede(f({}), 20);
  t.diagnostic(`com ajuda ${com}, sem ${sem}`); assert.ok(com > .85 && com > sem);
});
test('dedo parado e trêmulo não troca de casa', () => {
  const m = new Mundo(); const [a, b] = ponto(24.5, 5, 17.5); let atual = miraPor(m, a, b, ctx()), trocas = 0; const r = sorteio(2);
  for (let i = 0; i < 200; i++) { const n = miraPor(m, a + r() * 8 - 4, b + r() * 8 - 4, ctx({ atual })); if (String(n) !== String(atual)) trocas++; atual = n; } assert.equal(trocas, 0);
});
test('quebrar o apoio derruba a tocha; cavar ao lado do rio enche de água; base não quebra o mundo', () => {
  const m = new Mundo(); m.muda(24, 5, 17, B.tocha); m.muda(24, 4, 17, 0); assert.equal(m.em(24, 5, 17), 0);
  m.muda(24, 4, 20, 0); m.muda(24, 3, 20, 0); assert.ok([0, 14].includes(m.em(24, 3, 20)));
  for (let i = 0; i < N * N; i++) assert.equal(m.b[i], B.base);
});
import { casas } from '../jogo/formas.js';
test('formas: linha reta, cômodo oco, piso cheio, telhado fechado, limite de tamanho', () => {
  assert.equal(casas('linha', [5, 5, 5], [9, 5, 7]).L.length, 5);
  assert.equal(casas('parede', [5, 5, 5], [9, 5, 6], 3).L.length, 15);
  assert.equal(casas('parede', [5, 5, 5], [9, 5, 8], 3).L.length, 14 * 3);
  assert.equal(casas('piso', [9, 5, 8], [5, 5, 5]).L.length, 20);
  const t = casas('telhado', [0, 0, 0], [6, 0, 4]).L; assert.equal(new Set(t.map(String)).size, t.length); assert.equal(Math.max(...t.map(c => c[1])), 2);
  assert.equal(casas('piso', [0, 0, 0], [40, 0, 40]).w, 14);
});
