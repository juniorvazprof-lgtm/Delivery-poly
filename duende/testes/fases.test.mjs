import test from 'node:test'; import assert from 'node:assert/strict';
import { joga } from './robo.mjs'; import { criaSom } from '../src/som.js'; import { FASES } from '../src/mapas.js'; import { TEXTOS } from '../src/textos.js'; import { novo, passo } from '../src/sim.js';
const so = process.env.MAPA;
for (let f = 0; f < 4; f++) { if (so != null && +so !== f) continue;
  for (const s of [7, 11]) test(`mapa ${f + 1}, jogador ${s}: chega ao fim`, () => { const r = joga(f, s, { limite: 260 }); console.log(JSON.stringify(r)); assert.ok(r.venceu, JSON.stringify(r)); });
}
if (so == null || so === '0') {
  test('melodias fecham em compassos inteiros', () => { for (const [n, m] of Object.entries(criaSom().MUSICAS)) { const t = m.m.split(' ').reduce((a, x) => a + +(x.split(',')[1] || 1), 0); assert.ok(Math.abs(t / m.tempo - Math.round(t / m.tempo)) < 1e-6, `${n}: ${t} tempos`); assert.equal(Math.round(t / m.tempo) % m.b.split(' ').length, 0, `${n}: ${t / m.tempo} compassos, ${m.b.split(' ').length} baixos`); } });
  test('dicas existem', () => { for (const l of ['pt', 'en']) for (const f of FASES) for (const p of f().pl) if (p.dica) assert.ok(TEXTOS[l].dicas[p.dica], l + p.dica); const forma = o => typeof o === 'string' ? 1 : Array.isArray(o) ? o.map(forma) : Object.fromEntries(Object.keys(o).sort().map(k => [k, forma(o[k])])); assert.deepEqual(forma(TEXTOS.pt), forma(TEXTOS.en)); });
  test('chefe defende fora do cansaço e perde no máximo 3 por abertura', () => {
    const M = FASES[0](), st = novo(M, false), k = st.ini.findIndex(e => e.tipo === 'golem'), e = st.ini[k], pl = M.pl[e.pl]; let def = 0;
    st.chefe = k; const bate = est => { e.est = est; e.tm = 1; Object.assign(st.p, { x: e.x, y: pl.y, s: e.s - 1.8, g: e.pl, dir: 0, imune: 9, golpe: 0, cd: 0, atinge: [] }); passo(st, M, { x: 0, s: 0, golpe: true }, 1 / 60, n => { if (n === 'defesa') def++; }); for (let i = 0; i < 20; i++) passo(st, M, { x: 0, s: 0 }, 1 / 60, n => { if (n === 'defesa') def++; }); };
    const h = e.hp; bate('calmo'); assert.equal(e.hp, h); assert.ok(def > 0); e.lev = 0; bate('cansado'); bate('cansado'); assert.equal(e.hp, h - 2); bate('cansado'); assert.equal(e.hp, h - 3); assert.notEqual(e.est, 'cansado'); });
}
