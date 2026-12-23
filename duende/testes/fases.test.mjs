import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { joga } from './robo.mjs'; import { criaSom } from '../src/som.js'; import { FAIXAS } from '../src/faixas.js'; import { FASES, LUAR, TODAS, MUNDOS } from '../src/mapas.js'; import { TEXTOS } from '../src/textos.js'; import { docesNaMao, novo, passo, posPl, some, ARMAS, CHEFES } from '../src/sim.js';
const so = process.env.MAPA;
for (let f = 0; f < 4; f++) { if (so != null && +so !== f) continue;
  for (const s of [7, 11]) test(`mapa ${f + 1}, jogador ${s}: chega ao fim`, () => { const r = joga(f, s, { limite: 260 }); console.log(JSON.stringify(r)); assert.ok(r.venceu, JSON.stringify(r)); });
}
if (so == null || so === '0') {
  test('melodias fecham em compassos inteiros', () => { for (const [n, m] of Object.entries(criaSom().MUSICAS)) { const t = m.m.split(' ').reduce((a, x) => a + +(x.split(',')[1] || 1), 0); assert.ok(Math.abs(t / m.tempo - Math.round(t / m.tempo)) < 1e-6, `${n}: ${t} tempos`); assert.equal(Math.round(t / m.tempo) % m.b.split(' ').length, 0, `${n}: ${t / m.tempo} compassos, ${m.b.split(' ').length} baixos`); } });
  test('dicas existem', () => { for (const l of ['pt', 'en']) for (const f of TODAS) for (const p of f().pl) if (p.dica) assert.ok(TEXTOS[l].dicas[p.dica], l + p.dica); const forma = o => typeof o === 'string' ? 1 : Array.isArray(o) ? o.map(forma) : Object.fromEntries(Object.keys(o).sort().map(k => [k, forma(o[k])])); assert.deepEqual(forma(TEXTOS.pt), forma(TEXTOS.en)); });
  test('Trilha do Luar: chega ao fim, vira de lado e fica na linha', () => {
    const M = LUAR(); let fora = 0, lado = 0; for (const s of [1, 2]) { const r = joga(4, s, { limite: 260, log: (e, o, st) => { if (st.p.lat) { lado++; if (st.p.g >= 0 && st.p.x > M.lat.a + 5 && Math.abs(st.p.s - M.lat.s) > .6) fora++; } } }); assert.ok(r.venceu, JSON.stringify(r)); } assert.ok(lado > 20); assert.equal(fora, 0);
  });
  test('presente do alto no trecho lateral: sobe pela prateleira de baixo', () => {
    const M = LUAR(), d = M.pres[1], alta = d.pl, baixa = alta - 1, base = alta - 2, B = M.pl[baixa], A = M.pl[alta], st = novo(M, false); st.ini.forEach(e => { e.hp = 0; e.morto = -9; });
    Object.assign(st.p, { x: B.x - B.w / 2 - 1.2, y: M.pl[base].y, s: M.lat.s, g: base, seg: base }); let espera = 0;
    for (let f = 0; f < 1200 && !st.pres[1]; f++) { const p = st.p, alvo = p.g === baixa || (p.g < 0 && p.y > B.y - .2 && p.seg === baixa) ? A : B, e = alvo.x - alvo.w / 2; let x = 0, pulo = false;
      if (p.g >= 0) { if (alvo === A && p.x < e - 1.6) x = 1; else if (--espera < 0) { pulo = true; espera = 20; } } else { pulo = !p.duplo && p.vy < 1; x = p.y > alvo.y - .1 ? 1 : 0; } if (p.g === alta) x = 1;
      passo(st, M, { x, s: 0, pulo, segura: true }, 1 / 60, () => {}); }
    assert.ok(st.pres[1], JSON.stringify(st.p));
  });
  test('trecho lateral: ninguém atravessa plataforma nem sai da linha', () => {
    const M = LUAR(); let r = 7, batidas = 0, quadros = 0; const rnd = () => (r = r * 48271 % 2147483647) / 2147483647;
    M.pl.forEach((pl, i) => { if (!pl.lat) return; for (let k = 0; k < 24; k++) {
      const st = novo(M, false); st.ini.forEach(e => { e.hp = 0; e.morto = -9; }); st.t = rnd() * 6; Object.assign(st.p, { x: pl.x + (rnd() - .5) * (pl.w + 5), y: pl.y - (k % 2 ? 4.2 : -.1), s: M.lat.s, g: -1, vy: k % 2 ? 13 : 0, seg: i }); let x = 0, dentro = false;
      for (let f = 0; f < 240; f++) {
        if (f % 20 === 0) x = [-1, 0, 1][rnd() * 3 | 0]; const p = st.p; passo(st, M, { x, s: rnd() < .3 ? 1 : 0, pulo: rnd() < .06, segura: true }, 1 / 120, e => { if (e === 'cabeca') batidas++; if (e === 'volta' || e === 'morte') dentro = true; }); if (dentro) break; if (!p.lat || p.tir) continue; quadros++;
        assert.ok(Math.abs(p.s - M.lat.s) < .3, `fora da linha na ilha ${i}`);
        M.pl.forEach((q, j) => { const o = posPl(q, st.t); if (some(st, M, j)) return; if (Math.abs(p.x - o.x) < q.w / 2 && Math.abs(p.s - o.s) < q.l / 2 && p.y < o.y - .3 && p.y + 1.6 > o.y - q.h + .15) assert.fail(`dentro da ilha ${j} em x ${(p.x - o.x).toFixed(2)} y ${(p.y - o.y).toFixed(2)} quadro ${f}`); });
      } } });
    assert.ok(batidas > 10 && quadros > 5000, `${batidas} ${quadros}`);
  });
  test('ajudar custa doces, recupera coração e não acontece duas vezes', () => {
    for (const f of TODAS) { const M = f(); M.obras.forEach((o, i) => {
      const st = novo(M, false), evs = [], anda = (inp = {}) => passo(st, M, { x: 0, s: 0, ...inp }, 1 / 60, e => evs.push(e)); st.ini.forEach(e => { e.hp = 0; e.morto = -9; }); Object.assign(st.p, { x: o.x, y: o.y, s: o.s - 1, g: o.pl, hp: 2, imune: 9 }); anda(); assert.ok(evs.includes('pedido'), 'pede ajuda');
      if (o.custo) { anda({ golpe: true }); assert.ok(evs.includes('semDoce') && !st.obras[i]); st.p.cd = 0; } for (let k = 0; k < o.custo; k++) st.doces[k] = 1; const na = docesNaMao(st);
      anda({ golpe: true }); assert.equal(st.obras[i], 1, M.id + ' ' + o.tipo); assert.equal(docesNaMao(st), na - o.custo); assert.equal(st.p.hp, 3); anda({ golpe: true }); assert.equal(evs.filter(e => e === 'ajuda').length, 1);
      const antes = M.doces.filter(d => d.s < o.s).length, gasto = M.obras.slice(0, i + 1).reduce((a, q) => a + q.custo, 0); assert.ok(M.lat || antes * .6 > gasto, `${M.id} ${o.tipo}: ${antes} doces antes, gasto ${gasto}`);
    }); }
  });
  test('chefe da vila só fica livre com a mão estendida', () => {
    const M = FASES[0](), st = novo(M, false), e = st.ini.find(e => e.tipo === 'golem'), evs = [], anda = (inp = {}) => passo(st, M, { x: 0, s: 0, ...inp }, 1 / 60, q => evs.push(q)); st.chefe = e.k; e.hp = 0; e.morto = 0; st.livra = true; Object.assign(st.p, { x: e.x, y: e.y, s: e.s - 6, g: e.pl });
    for (let k = 0; k < 300; k++) anda(); assert.ok(!st.venceu && !st.fim, 'espera'); anda({ golpe: true }); assert.ok(!st.fim, 'de longe não vale'); st.p.s = e.s - 2; st.p.x = e.x; st.p.golpe = 0; anda({ golpe: true }); assert.ok(evs.includes('perdao')); for (let k = 0; k < 260; k++) anda(); assert.ok(st.venceu);
  });
  test('todo evento sonoro tem efeito e todo efeito tem evento', () => {
    const lê = f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), FX = criaSom().FX, evs = new Set();
    for (const m of lê('sim.js').matchAll(/\bev\(([^()]*)\)/g)) for (const q of m[1].matchAll(/'([a-z][A-Za-z]*)'/g)) evs.add(q[1]);
    for (const m of lê('main.js').matchAll(/som\.fx\('([a-z][A-Za-z]*)'\)/g)) evs.add(m[1]);
    for (const m of lê('cena.js').matchAll(/api\.som\?\.\('([a-z][A-Za-z]*)'\)/g)) evs.add(m[1]);
    for (const t of Object.keys(ARMAS)) evs.add(t); // 'especial' toca o efeito do tipo da arma
    const calados = ['especial', 'dica', 'combo', 'borda', 'volta', 'pedido']; // sem som próprio: viram texto, visual ou som de outro evento
    for (const c of calados) assert.ok(evs.has(c), 'calado que não existe mais: ' + c);
    for (const e of evs) if (!calados.includes(e)) assert.ok(FX[e], 'evento sem som: ' + e);
    for (const k of Object.keys(FX)) assert.ok(evs.has(k), 'efeito sem evento: ' + k);
  });
  test('todo texto pedido pelo jogo existe em PT e EN', () => {
    const lê = f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), chaves = new Set();
    for (const m of lê('main.js').matchAll(/tx\('([a-zA-Z]+(?:\.[a-zA-Z]+)*)'/g)) chaves.add(m[1]);
    for (const m of lê('pagina.html').matchAll(/data-ta?="([a-zA-Z]+)"/g)) chaves.add(m[1]);
    for (const m of lê('sim.js').matchAll(/ataca\(st, M, [^,]+, \d+, '([a-z]+)'/g)) chaves.add('combo.' + m[1]);
    for (const f of TODAS) { const M = f(); chaves.add('mapas.' + M.id); chaves.add('fim.' + M.id); if (M.mundo) { chaves.add('versos.' + M.id); for (const l of ['pt', 'en']) assert.equal(TEXTOS[l].versos[M.id].length, M.pl.filter(p => p.cp).length, 'um versículo por lampião: ' + M.id); } for (const o of M.obras) chaves.add('obras.' + o.tipo); }
    for (const w of MUNDOS) chaves.add('mundos.' + w.id);
    for (const c of CHEFES) chaves.add('chefes.' + c);
    for (const a of Object.keys(ARMAS)) chaves.add('armas.' + a);
    for (const l of ['pt', 'en']) for (const k of chaves) assert.ok(k.split('.').reduce((o, q) => o?.[q], TEXTOS[l]) != null, l + ': falta ' + k);
  });
  test('cada mapa tem trilha gravada e sintetizada, e toda música agenda notas válidas', () => {
    const sp = criaSom(); assert.ok(sp.MUSICAS.menu && sp.MUSICAS.chefe, 'menu e chefe são sintetizados');
    for (const f of TODAS) { const M = f(); assert.ok(FAIXAS[M.faixa || M.id], 'sem trilha gravada: ' + M.id); assert.ok(sp.MUSICAS[M.musica], 'sem trilha sintetizada: ' + M.musica); }
    assert.deepEqual(Object.keys(FAIXAS).sort(), FASES.map(f => f().id).sort());
    for (const n of Object.keys(sp.MUSICAS)) { const s = sp.seq(n); assert.ok(s.ev.length > 8 && s.dur > 0 && s.ev.every(e => Number.isFinite(e[2]) && e[2] > 0 && e[3] > 0), 'música ' + n); }
  });
  test('chefe defende fora do cansaço e perde no máximo 3 por abertura', () => {
    const M = FASES[0](), st = novo(M, false), k = st.ini.findIndex(e => e.tipo === 'golem'), e = st.ini[k], pl = M.pl[e.pl]; let def = 0;
    st.chefe = k; const bate = est => { e.est = est; e.tm = 1; Object.assign(st.p, { x: e.x, y: pl.y, s: e.s - 1.8, g: e.pl, dir: 0, imune: 9, golpe: 0, cd: 0, atinge: [] }); passo(st, M, { x: 0, s: 0, golpe: true }, 1 / 60, n => { if (n === 'defesa') def++; }); for (let i = 0; i < 20; i++) passo(st, M, { x: 0, s: 0 }, 1 / 60, n => { if (n === 'defesa') def++; }); };
    const h = e.hp; bate('calmo'); assert.equal(e.hp, h); assert.ok(def > 0); e.lev = 0; bate('cansado'); bate('cansado'); assert.equal(e.hp, h - 2); bate('cansado'); assert.equal(e.hp, h - 3); assert.notEqual(e.est, 'cansado'); });
}
