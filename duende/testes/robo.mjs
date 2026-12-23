// Jogador automático: a cada decisão, imagina alguns futuros curtos e fica com o melhor.
import { novo, passo, copia, posPl, some, pertoTirolesa, CHEFES } from '../src/sim.js';
import { TODAS } from '../src/mapas.js';
const H = 1 / 60;
export function joga(n, semente = 1, { limite = 600, facil = false, log, pres = null, trilha } = {}) {
  let r = semente * 7919 % 2147483647; const rnd = () => (r = r * 48271 % 2147483647) / 2147483647;
  const M = TODAS[n](), st = novo(M, facil), cam = M.pl.map((p, i) => i).filter(i => !M.pl[i].lado), dano = {}, tempo = {};
  const ordem = i => { const k = cam.indexOf(i); return k; };
  let atual = 0, ultimo = 0;
  // pres: começa na ilha principal mais próxima do presente e só quer pegá-lo.
  const D = pres == null ? null : M.pres[pres];
  if (D) {
    const L = M.pl[D.pl], vao = i => { const q = M.pl[i]; return Math.hypot(Math.max(0, Math.abs(q.x - L.x) - (q.w + L.w) / 2), Math.max(0, Math.abs(q.s - L.s) - (q.l + L.l) / 2)) + Math.max(0, L.y - q.y - 2) * 2; };
    const i = cam.reduce((a, b) => vao(b) < vao(a) ? b : a), q = M.pl[i]; Object.assign(st.p, { x: q.x, y: q.y, s: q.s, g: i, seg: i }); st.ini.forEach(e => { e.hp = 0; e.morto = -9; });
  }
  const nota = (s, hp0, m0, alvo) => {
    const p = s.p; let v = 0;
    if (s.mortes > m0) return -1e4;
    v -= (hp0 - p.hp) * 60;
    if (D) return v + (s.pres[pres] ? 500 : -4 * Math.hypot(D.x - p.x, D.s - p.s) - 2 * Math.max(0, D.y - p.y)) + (p.g >= 0 ? 4 : 0);
    const o = posPl(M.pl[alvo], s.t), pl = M.pl[alvo];
    if (s.fim) v += 400;
    if (s.livra) { const e = s.ini[s.chefe]; v += 100 - Math.hypot(e.x - p.x, e.s - p.s) * 6; }
    else if (s.chefe >= 0) {
      const e = s.ini[s.chefe]; v -= e.hp * 25; const d = Math.hypot(e.x - p.x, e.s - p.s); v -= Math.abs(d - (e.est === 'cansado' ? 1.8 : 5));
      const A = M.pl[e.pl]; if (Math.abs(p.x - A.x) > A.w / 2 - 1 || Math.abs(p.s - A.s) > A.l / 2 - 1) v -= 6;
    } else {
      const dx = Math.max(0, Math.abs(p.x - o.x) - pl.w / 2 + .5), ds = Math.max(0, Math.abs(p.s - o.s) - pl.l / 2 + .5);
      v -= Math.hypot(dx, ds) * 4; if (p.y < o.y - 1) v -= (o.y - p.y) * 1.5;
      if (p.tir) v += 15;
      if (p.g >= 0) { v += 4; if (ordem(p.g) >= 0) v += (ordem(p.g) - ordem(alvo)) * 5 + 5; }
    }
    if (p.g < 0 && !p.tir) { // há chão alcançável?
      let ok = false; M.pl.forEach((q, i) => { if (Math.abs(q.s - p.s) < q.l / 2 + 1 && !some(s, M, i)) { const c = posPl(q, s.t); if (c.y < p.y + .5 && Math.abs(c.x - p.x) < q.w / 2 && Math.abs(c.s - p.s) < q.l / 2) ok = true; } });
      if (!ok) v -= p.duplo ? 14 : 5;
    }
    return v;
  };
  const N = Math.round(limite / H); let pl = null, k = 0, tick = 0;
  for (; tick < N && !st.venceu && !(D && st.pres[pres]); tick++) {
    if (k <= 0) {
      const p = st.p; if (p.g >= 0 && ordem(p.g) >= 0) atual = p.g;
      let alvo = cam[Math.min(cam.length - 1, ordem(atual) + 1)];
      const T = pertoTirolesa(M, p), o = posPl(M.pl[alvo], st.t), P = M.pl[alvo];
      let tx = o.x, ts = o.s; const A = M.pl[atual];
      const tir = M.tir.find(q => q.a[2] < A.s + A.l / 2 && q.a[2] > A.s - A.l / 2 && Math.abs(q.a[0] - A.x) < A.w / 2 + 1);
      if (tir && !p.tir) { tx = tir.a[0]; ts = tir.a[2]; }
      if (A.mola && p.g === atual) { tx = A.x + A.mola[0][0]; ts = A.s + A.mola[0][1]; }
      if (st.chefe >= 0) { const e = st.ini[st.chefe]; tx = e.x; ts = e.s; }
      if (D) { tx = D.x; ts = D.s; }
      const base = Math.atan2(Math.max(-P.w / 2, Math.min(P.w / 2, p.x - tx)) * 0 + tx - p.x, ts - p.s);
      const planos = [];
      const sorteia = () => ({ a: base + (rnd() < .4 ? 0 : (rnd() - .5) * (rnd() < .3 ? 6.28 : 2)), f: rnd() < .15 ? 0 : rnd() < .2 ? .5 : 1, j: rnd() < .55 ? (rnd() * 26 | 0) : -1, j2: rnd() < .5 ? 14 + (rnd() * 40 | 0) : -1, g: rnd() < .35 ? (rnd() * 25 | 0) : -1, b: rnd() < .25 ? 1 + (rnd() * 12 | 0) : -1, a2: null });
      if (pl) planos.push({ ...pl, j: pl.j - 8, j2: pl.j2 - 8, g: pl.g - 8 });
      if (tir && T >= 0) planos.push({ a: base, f: 0, j: -1, j2: -1, g: 0, b: -1 });
      for (let q = 0; q < 26; q++) { const x = sorteia(); if (rnd() < .4) { x.a2 = base + (rnd() - .5) * 2; x.f2 = rnd() < .3 ? 0 : 1; } planos.push(x); }
      let melhor = -1e9;
      for (const q of planos) {
        const s = copia(st); let v = 0;
        for (let i = 0; i < 60; i++) { passo(s, M, ent(q, i), H); if (i === 25) v += nota(s, p.hp, st.mortes, alvo) * .25; if (s.mortes > st.mortes || s.venceu) break; }
        v += nota(s, p.hp, st.mortes, alvo); if (s.venceu) v += 1e4;
        if (v > melhor) { melhor = v; pl = q; }
      }
      k = 8; pl.i = 0;
    }
    const g = st.p.g; if (g >= 0) ultimo = g;
    const e0 = ent(pl, pl.i++); trilha?.push({ ...e0 });
    trilha?.pos?.push([st.p.x, st.p.s, st.t]);
    passo(st, M, e0, H, (e, o) => { if (e === 'dor' || e === 'queda' || e === 'morte') { const q = ultimo + e[0]; dano[q] = (dano[q] || 0) + 1; } if (e === 'cp') tempo[st.cp] = st.t | 0; if (log) log(e, o, st); });
    k--;
  }
  return { fase: n + 1, pegou: D ? !!st.pres[pres] : undefined, venceu: st.venceu, tempo: +st.t.toFixed(0), mortes: st.mortes, hp: st.p.hp, ilha: atual, doces: st.doces.reduce((a, b) => a + b, 0) + '/' + st.doces.length, abates: st.abates + '/' + st.ini.length, dano: JSON.stringify(dano), cps: Object.keys(tempo).length };
}
const ent = (q, i) => { const d = q.a2 != null && i > 20; const a = d ? q.a2 : q.a, f = d ? q.f2 : q.f; return { x: Math.sin(a) * f, s: Math.cos(a) * f, segura: true, pulo: i === q.j || i === q.j2, golpe: i === q.g, esp: i === q.b }; };
if (process.argv[1].endsWith('robo.mjs')) console.log(JSON.stringify(joga(+process.argv[2] - 1, +process.argv[3] || 1, { limite: +process.argv[4] || 400 })));
