// Regras do jogo: herói, inimigos, golpes, itens. Sem desenho nem som, para poder ser testado.
import { geraMapa, livre, visao, campo, desce, colide, salaDe, cel, N, T } from './mapa.js'; import { criaItem, MELHORIAS } from './itens.js';
const { sin, cos, hypot, atan2, min, max, abs, exp, PI, round } = Math, lim = (v, a, b) => max(a, min(b, v));
export const giro = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; };
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z), para = (a, b) => atan2(b.x - a.x, b.z - a.z);
export const HAB = { giro: { n: 'Redemoinho', custo: 24 }, inv: { n: 'Investida', cd: 6 }, sal: { n: 'Salto', cd: 9 }, luz: { n: 'Clarão', cd: 32 }, esq: { n: 'Esquiva', cd: 3.2 }, poc: { n: 'Poção' } };
export const TIPOS = {
  esqueleto: { n: 'Ossada', hp: 40, d: 11, v: 4.1, r: .5, alc: 1.5, xp: 8 }, arqueiro: { n: 'Arqueiro', hp: 28, d: 11, v: 3.2, r: .5, alc: 10, xp: 9 }, diabrete: { n: 'Diabrete', hp: 18, d: 22, v: 5.8, r: .4, alc: 1.6, xp: 6 },
  bruto: { n: 'Bruto', hp: 150, d: 30, v: 2.8, r: .95, alc: 2.7, xp: 22 }, xama: { n: 'Herege', hp: 46, d: 18, v: 2.8, r: .5, alc: 11, xp: 14 }, chefe: { n: 'Guardião', hp: 3000, d: 30, v: 3.1, r: 1.6, alc: 4, xp: 160 },
};
export const ELITES = { veloz: 'Veloz', brasa: 'Flamejante', escudo: 'Blindado' }, CHEFES = ['Mórbius, o Carcereiro', 'A Sombra do Claustro', 'Azarel, Rei das Cinzas', 'O Colosso Esquecido'];
export const xpPara = n => round(55 * 1.27 ** (n - 1));
export const novoHeroi = () => ({ nivel: 1, xp: 0, pontos: 0, mel: {}, eq: { arma: null, arm: null, anel: null }, bolsa: [], poc: 3 });
export function atributos(h) {
  const S = { dano: 0, vida: 0, crit: 0, critd: 0, velAtq: 0, vel: 0, furia: 0, recarga: 0 }, m = k => h.mel[k] || 0; for (const i of Object.values(h.eq)) if (i) for (const [a, v] of Object.entries(i.st)) S[a] += v; const e = h.eq;
  return { dano: (9 + h.nivel * 1.7 + (e.arma?.base || 0)) * (1 + S.dano / 100) * (1 + m('forca') * .12), vida: round((105 + h.nivel * 13 + S.vida + (e.anel?.base || 0)) * (1 + m('vigor') * .15)), arm: e.arm?.base || 0, crit: min(.75, .06 + S.crit / 100 + m('precisao') * .06), critd: 1.6 + S.critd / 100, velAtq: 1 + S.velAtq / 100, vel: 6.6 * (1 + S.vel / 100 + m('passo') * .07), furia: 1 + S.furia / 100 + m('furia') * .25, rec: max(.4, (1 - min(.4, S.recarga / 100)) * .9 ** m('pressa')), area: 1 + m('alcance') * .12, sede: m('sede') * .02, esp: m('espinhos') * .5, esq: 1 + m('folego'), asp: new Set(Object.values(e).filter(i => i?.asp).map(i => i.asp)) };
}
export function novaFase(her, prof = 1, rnd = Math.random) {
  const m = geraMapa(rnd, prof), st = { m, prof, rnd, t: 0, ini: [], proj: [], avisos: [], itens: [], nid: 0, portal: null, campo: null, tc: 0, vistas: new Set([m.inicio.i]), mortos: 0 };
  const h = st.h = Object.assign({}, her, { x: m.inicio.cx, z: m.inicio.cz, a: PI * .75, fur: 30, cd: { inv: 0, sal: 0, luz: 0 }, cdMax: {}, esq: 1, esqT: 0, acao: null, invul: 0, combo: 0, comboT: 0, fila: null, dor: 0, cura: 0, morto: false, anda: 0, giro: 0, ultDano: 9 }); recalcula(h); h.hp = h.A.vida; h.esq = h.A.esq;
  for (const s of m.salas) { if (s === m.inicio) continue; if (s === m.chefe) { poeInimigo(st, 'chefe', s.cx, s.cz, s.i); continue; }
    const n = 5 + min(5, prof) * .5 + rnd() * 3 + min(2, s.w * s.h / 60) | 0, p = [['esqueleto', 5], ['arqueiro', 2.2], ['diabrete', prof > 1 || s.dist > 1 ? 2 : 0], ['bruto', prof > 1 || s.dist > 1 ? 1 : 0], ['xama', prof > 1 || s.dist > 2 ? 1.2 : 0]], tot = p.reduce((a, b) => a + b[1], 0);
    for (let k = 0; k < n; k++) { let r = rnd() * tot; const tipo = p.find(q => (r -= q[1]) < 0)?.[0] || 'esqueleto', q = lugar(st, s); poeInimigo(st, tipo, q.x, q.z, s.i); }
    if (rnd() < .38 + prof * .04) { const q = lugar(st, s), E = Object.keys(ELITES); poeInimigo(st, rnd() < .5 ? 'bruto' : 'esqueleto', q.x, q.z, s.i, E[rnd() * E.length | 0]); } }
  return st;
}
const lugar = (st, s) => { for (let t = 0; t < 40; t++) { const x = (s.x + 1.2 + st.rnd() * (s.w - 2.4)) * T, z = (s.z + 1.2 + st.rnd() * (s.h - 2.4)) * T; if (livre(st.m, x, z)) return { x, z }; } return { x: s.cx, z: s.cz }; };
export function poeInimigo(st, tipo, x, z, sala, elite = null, acordado = false) {
  const F = TIPOS[tipo], k = 1.62 ** (st.prof - 1), e = { id: ++st.nid, tipo, elite, x, z, a: st.rnd() * 7, r: F.r * (elite ? 1.3 : 1), hp: F.hp * k * (elite ? 4.2 : 1), d: F.d * 1.36 ** (st.prof - 1) * (elite ? 1.3 : 1), v: F.v * (elite === 'veloz' ? 1.45 : 1) * (.92 + st.rnd() * .16), est: acordado ? 'segue' : 'dorme', t: 0, cd: st.rnd() * 1.2, tonto: 0, dor: 0, vx: 0, vz: 0, sala, esc: 0, cdE: 3, giros: 0, fase: 0, nasce: acordado ? .5 : 0, lado: st.rnd() < .5 ? -1 : 1 }; e.hpM = e.hp; if (tipo === 'chefe') e.nome = CHEFES[(st.prof - 1) % 4]; else if (elite) e.nome = `${F.n} ${ELITES[elite]}`; st.ini.push(e); return e;
}
export function recalcula(h) { const v = h.A?.vida; h.A = atributos(h); if (v && h.hp) h.hp = min(h.A.vida, h.hp * h.A.vida / v); h.esq = min(h.esq ?? 1, h.A.esq); }
// ---------- dano ----------
function fere(st, e, base, ev, { emp = 0, a = null, tonto = 0, hab = '', furia = 0 } = {}) {
  if (e.hp <= 0 || e.nasce > 0) return false; const h = st.h, A = h.A, crit = st.rnd() < A.crit; let d = base * (.9 + st.rnd() * .2) * (crit ? A.critd : 1); if (e.esc > 0) d *= .25; e.hp -= d; e.dor = .14; const F = e.tipo === 'chefe' ? 0 : e.elite || e.tipo === 'bruto' ? .35 : 1, ang = a ?? para(h, e); e.vx += sin(ang) * emp * F; e.vz += cos(ang) * emp * F;
  if (tonto && e.tipo !== 'chefe') { e.tonto = max(e.tonto, tonto * (e.elite ? .5 : 1)); cancela(st, e); } acorda(st, e, ev); if (A.sede) h.hp = min(A.vida, h.hp + d * A.sede); if (furia) h.fur = min(100, h.fur + furia * A.furia); ev('acerta', e, { d: max(1, round(d)), crit, bloq: e.esc > 0 }); if (e.hp <= 0) morre(st, e, ev, hab); return true;
}
function cancela(st, e) { if (e.est === 'arma') { e.est = 'segue'; e.cd = .5; st.avisos = st.avisos.filter(q => q.dono !== e.id || q.solto); } }
function acorda(st, e, ev) { if (e.est !== 'dorme') return; if (e.tipo === 'chefe') ev('chefe', e); for (const q of st.ini) if (q.sala === e.sala && q.est === 'dorme') { q.est = 'segue'; q.cd = .3 + st.rnd() * .9; } }
function morre(st, e, ev, hab) {
  e.hp = 0; st.mortos++; st.avisos = st.avisos.filter(q => q.dono !== e.id || q.solto); const h = st.h, c = e.tipo === 'chefe'; ev('morre', e, hab); if (hab === 'inv' && h.A.asp.has('cacador')) h.cd.inv = 0;
  h.xp += TIPOS[e.tipo].xp * 1.22 ** (st.prof - 1) * (e.elite ? 4 : 1); while (h.xp >= xpPara(h.nivel)) { h.xp -= xpPara(h.nivel); h.nivel++; h.pontos++; recalcula(h); h.hp = h.A.vida; ev('nivel', h); }
  const nv = st.prof * 2 - 1 + (h.nivel >> 2), cai = o => { const a = st.rnd() * 7, d = .6 + st.rnd() * 1.2, p = { x: e.x + sin(a) * d, z: e.z + cos(a) * d }; colide(st.m, p, .5); st.itens.push({ id: ++st.nid, x: p.x, z: p.z, t: 0, ...o }); };
  if (c) { cai({ it: criaItem(st.rnd, nv + 1, { minRar: 3 }) }); cai({ it: criaItem(st.rnd, nv, { minRar: 1 }) }); cai({ it: criaItem(st.rnd, nv, { minRar: 1 }) }); cai({ poc: 1 }); for (const q of st.ini) if (q.hp > 0 && q.sala === e.sala) { q.hp = 0; ev('morre', q, ''); } st.portal = { x: st.m.chefe.cx, z: st.m.chefe.cz, t: 0 }; for (const p of st.proj) if (!p.meu) p.fora = true; st.avisos = st.avisos.filter(q => q.meu); ev('portal', st.portal); }
  else if (e.elite) { cai({ it: criaItem(st.rnd, nv, { minRar: 1 }) }); if (st.rnd() < .5) cai({ poc: 1 }); } else { if (st.rnd() < .085) cai({ it: criaItem(st.rnd, nv) }); if (st.rnd() < .07) cai({ poc: 1 }); }
  if (e.elite === 'brasa') st.avisos.push({ f: 'circ', x: e.x, z: e.z, r: 3, t: 0, dur: 1, d: e.d, dono: e.id, solto: true });
}
function fereHeroi(st, d, ev, de) {
  const h = st.h; if (h.morto) return; if (h.invul > 0) { if (!h.des) { h.des = .4; ev('desvia', h); } return; } const A = h.A; d *= 1 - A.arm / (A.arm + 60 + st.prof * 22); if (h.acao?.tipo === 'giro') d *= .75; h.hp -= d; h.dor = .25; h.ultDano = 0; ev('ferido', h, round(d)); if (A.esp && de && dist(de, h) < 3.5) fere(st, de, d * A.esp * 2, ev); if (h.hp <= 0) { h.hp = 0; h.morto = true; h.acao = null; ev('morreu', h); }
}
const area = (st, x, z, r, f) => { for (const e of [...st.ini]) if (e.hp > 0 && hypot(e.x - x, e.z - z) < r + e.r) f(e); };
// ---------- herói ----------
export const maisPerto = (st, r, a = null) => { let b = null, m = 1e9; const h = st.h; for (const e of st.ini) { if (e.hp <= 0 || e.nasce > 0) continue; const d = dist(h, e) - e.r, c = d + (a === null ? 0 : abs(giro(para(h, e) - a)) * 1.2); if (d < r && c < m && visao(st.m, h.x, h.z, e.x, e.z)) { m = c; b = e; } } return b; };
function rumo(st, o, x, z, r, guarda) { if (visao(st.m, o.x, o.z, x, z, r * .9)) { const d = hypot(x - o.x, z - o.z) || 1; return [(x - o.x) / d, (z - o.z) / d]; } const k = cel(z) * N + cel(x); if (guarda.k !== k) { guarda.k = k; guarda.D = campo(st.m, x, z, 999); } return desce(st.m, guarda.D, o.x, o.z); }
const usa = (h, k) => { h.cd[k] = h.cdMax[k] = HAB[k].cd * h.A.rec; };
function heroi(st, inp, dt, ev) {
  const h = st.h, A = h.A, C = ['inv', 'sal', 'luz', 'esq', 'poc']; for (const k of ['inv', 'sal', 'luz']) h.cd[k] = max(0, h.cd[k] - dt); for (const k of ['invul', 'dor', 'comboT', 'des']) h[k] = max(0, (h[k] || 0) - dt); if (!h.comboT) h.combo = 0; h.ultDano += dt;
  if (h.esq < A.esq) { h.esqT += dt; if (h.esqT >= HAB.esq.cd * A.rec) { h.esqT = 0; h.esq++; } } if (h.cura > 0) { const q = min(h.cura, A.vida * .4 * dt); h.cura -= q; h.hp = min(A.vida, h.hp + q); }
  for (const k of C) if (inp[k]) h.fila = { k, t: .25 }; if (h.fila && (h.fila.t -= dt) < 0) h.fila = null;
  // mira: ponto dado pelo mouse, ou o inimigo mais próximo no celular
  const viraP = inp.mx || inp.mz ? atan2(inp.mx, inp.mz) : h.a, alvo = inp.auto ? maisPerto(st, 9, viraP) : st.ini.find(e => e.id === inp.alvo && e.hp > 0), mira = inp.auto ? alvo ? para(h, alvo) : viraP : inp.mira ? atan2(inp.mira.x - h.x, inp.mira.z - h.z) : h.a, ac = h.acao;
  if (h.fila?.k === 'poc') { h.fila = null; if (h.poc > 0 && h.hp < A.vida) { h.poc--; h.cura += A.vida * .45; ev('pocao', h); if (A.asp.has('sentinela')) { area(st, h.x, h.z, 5, e => fere(st, e, A.dano * .6, ev, { emp: 6, tonto: 1.2 })); ev('onda', h, { r: 5, c: '#ffe9b0' }); } } }
  const solta = !ac || ac.tipo === 'giro' || ac.tipo === 'golpe' && ac.feito;
  if (h.fila && (solta || h.fila.k === 'esq' && !['sal', 'inv'].includes(ac?.tipo))) { const k = h.fila.k; h.fila = null;
    if (k === 'esq' && h.esq > 0) { h.esq--; const a = inp.mx || inp.mz ? viraP : inp.auto ? h.a : inp.mira ? mira : h.a; h.acao = { tipo: 'esq', t: 0, dur: .27, a }; h.a = a; h.invul = max(h.invul, .36); if (A.asp.has('brasa')) st.avisos.push({ f: 'circ', x: h.x, z: h.z, r: 3 * A.area, t: 0, dur: .55, d: A.dano * 1.6, meu: true, solto: true }); ev('esquiva', h); }
    else if (k === 'inv' && !h.cd.inv) { usa(h, 'inv'); h.a = mira; h.acao = { tipo: 'inv', t: 0, dur: .3, a: mira, pegos: new Set() }; h.invul = max(h.invul, .3); ev('investida', h); }
    else if (k === 'sal' && !h.cd.sal) { usa(h, 'sal'); const p = inp.auto ? alvo || { x: h.x + sin(h.a) * 4, z: h.z + cos(h.a) * 4 } : inp.mira || h, d = min(9.5, dist(h, p)); let q = { x: h.x, z: h.z }; for (let u = d; u > 0; u -= .4) { const c = { x: h.x + sin(mira) * u, z: h.z + cos(mira) * u }; if (livre(st.m, c.x, c.z)) { q = c; break; } } colide(st.m, q, .55); h.a = mira; h.acao = { tipo: 'sal', t: 0, dur: .52, de: { x: h.x, z: h.z }, ate: q }; h.invul = max(h.invul, .56); ev('salto', h); }
    else if (k === 'luz' && !h.cd.luz) { usa(h, 'luz'); h.acao = { tipo: 'luz', t: 0, dur: .55 }; h.invul = max(h.invul, .6); ev('prepara', h); } }
  let mx = inp.mx || 0, mz = inp.mz || 0, vel = A.vel, quer = inp.atacar; const alc = 2.5 * A.area;
  if (!mx && !mz) { if (alvo && inp.atacar && dist(h, alvo) > alc + alvo.r - .5 && !inp.parado) { [mx, mz] = rumo(st, h, alvo.x, alvo.z, .5, h.g1 ??= {}); quer = false; } else if (inp.destino && !inp.atacar && hypot(inp.destino.x - h.x, inp.destino.z - h.z) > .35) [mx, mz] = rumo(st, h, inp.destino.x, inp.destino.z, .5, h.g2 ??= {}); }
  // redemoinho: segura para girar enquanto houver fúria
  if (inp.giro && (!h.acao || h.acao.tipo === 'giro' || h.acao.tipo === 'golpe' && h.acao.feito) && h.fur > (h.acao?.tipo === 'giro' ? 0 : 12)) { if (h.acao?.tipo !== 'giro') h.acao = { tipo: 'giro', t: 0, tic: 0, dur: 1e9 }; } else if (h.acao?.tipo === 'giro') h.acao = null;
  if (!h.acao && quer) { h.combo = h.comboT > 0 ? h.combo % 3 + 1 : 1; const f = h.combo === 3; h.a = mira; h.acao = { tipo: 'golpe', t: 0, dur: (f ? .56 : .42) / A.velAtq, n: h.combo, feito: false }; h.comboT = 1.1; ev('golpe', h, h.combo); }
  const q = h.acao; let fx = 0, fz = 0; if (q) { q.t += dt; const u = q.t / q.dur;
    if (q.tipo === 'golpe') { vel *= .32; if (u < .4) { const e = maisPerto(st, 3.2, h.a), p = !e || dist(h, e) - e.r > 1 ? 4.5 : .8; fx = sin(h.a) * p; fz = cos(h.a) * p; } if (!q.feito && u >= .42) { q.feito = true; const f = q.n === 3; let n = 0; area(st, h.x, h.z, alc * (f ? 1.15 : 1), e => { if (abs(giro(para(h, e) - h.a)) < (f ? 1.35 : 1.05) || dist(h, e) < e.r + .7) n += fere(st, e, A.dano * (f ? 1.65 : 1), ev, { emp: f ? 10 : 3.5, tonto: f ? .35 : .08, furia: 9, a: null, hab: 'golpe' }); }); ev('corte', h, { n, f }); if (f && A.asp.has('lume')) st.proj.push({ id: ++st.nid, meu: true, luz: true, x: h.x, z: h.z, a: h.a, v: 17, r: 1.1, d: A.dano * 1.2, t: 0, vida: .6, pegos: new Set() }); } }
    if (q.tipo === 'giro') { vel *= .86; h.fur = max(0, h.fur - HAB.giro.custo * dt); if ((q.tic -= dt) <= 0) { q.tic = .2 / A.velAtq; let n = 0; area(st, h.x, h.z, 2.7 * A.area, e => { n += fere(st, e, A.dano * .55, ev, { emp: A.asp.has('vortice') ? 0 : 1.5, hab: 'giro' }); }); ev('gira', h, n); } if (A.asp.has('vortice')) area(st, h.x, h.z, 6.5, e => { if (e.tipo !== 'chefe' && dist(h, e) > 1.6) { const a = para(e, h); e.vx += sin(a) * 26 * dt; e.vz += cos(a) * 26 * dt; } }); }
    if (q.tipo === 'inv') { mx = mz = 0; fx = sin(q.a) * 28; fz = cos(q.a) * 28; area(st, h.x, h.z, 1.4 * A.area, e => { if (!q.pegos.has(e.id)) { q.pegos.add(e.id); fere(st, e, A.dano * 1.7, ev, { emp: 9, a: q.a, tonto: .9, furia: 6, hab: 'inv' }); } }); }
    if (q.tipo === 'esq') { mx = mz = 0; const k = 20 * (1.25 - .5 * u); fx = sin(q.a) * k; fz = cos(q.a) * k; }
    if (q.tipo === 'sal') { mx = mz = 0; const k = min(1, u); h.x = q.de.x + (q.ate.x - q.de.x) * k; h.z = q.de.z + (q.ate.z - q.de.z) * k; h.alt = sin(k * PI) * 3; if (u >= 1) { h.alt = 0; const r = 3.7 * A.area, bate = () => area(st, h.x, h.z, r, e => fere(st, e, A.dano * 2.4, ev, { emp: 8, tonto: 1, furia: 5, hab: 'sal' })); bate(); ev('impacto', h, { r }); if (A.asp.has('eco')) st.avisos.push({ f: 'circ', x: h.x, z: h.z, r: r * 1.15, t: 0, dur: .7, d: A.dano * 1.7, meu: true, solto: true }); } }
    if (q.tipo === 'luz') { vel = 0; if (!q.feito && u > .45) { q.feito = true; const r = 8 * A.area; area(st, h.x, h.z, r, e => fere(st, e, A.dano * 4.2, ev, { emp: 11, tonto: 1.8, hab: 'luz' })); h.hp = min(A.vida, h.hp + A.vida * .25); st.proj = st.proj.filter(p => p.meu); ev('clarao', h, { r }); } }
    if (q.t >= q.dur) h.acao = null; }
  const m = hypot(mx, mz); if (m > 0) { const k = max(1, m); mx /= k; mz /= k; if (!h.acao || h.acao.tipo === 'giro') h.a = giro(h.a + giro(atan2(mx, mz) - h.a) * (1 - exp(-dt * 18))); } h.anda += (min(1, m) - h.anda) * (1 - exp(-dt * 14));
  if (h.acao?.tipo !== 'sal') { const n = 2; for (let i = 0; i < n; i++) { h.x += (mx * vel + fx) * dt / n; h.z += (mz * vel + fz) * dt / n; colide(st.m, h, .5); } }
}
// ---------- inimigos ----------
const arma = (e, t, g) => { e.est = 'arma'; e.t = 0; e.dur = t; e.g = g; };
function inimigo(st, e, dt, ev) {
  const h = st.h, F = TIPOS[e.tipo]; for (const k of ['dor', 'tonto', 'esc', 'nasce']) e[k] = max(0, e[k] - dt); const d = dist(e, h);
  if (e.est === 'dorme') { if (d < 11.5 && !h.morto && visao(st.m, e.x, e.z, h.x, h.z)) acorda(st, e, ev); return; }
  const at = exp(-dt * 9); e.x += e.vx * dt; e.z += e.vz * dt; e.vx *= at; e.vz *= at; e.anda = 0; if (e.tonto > 0 || e.nasce > 0) { colide(st.m, e, e.r); return; } e.cd -= dt; const v = visao(st.m, e.x, e.z, h.x, h.z);
  if (e.elite) { e.cdE -= dt; if (e.cdE <= 0 && d < 12 && v) { e.cdE = e.elite === 'escudo' ? 8 : 3.6; if (e.elite === 'escudo') { e.esc = 2.6; ev('blinda', e); } if (e.elite === 'brasa') st.avisos.push({ f: 'circ', x: h.x, z: h.z, r: 2.3, t: 0, dur: 1.15, d: e.d, dono: e.id, solto: true }); } }
  if (h.morto) return colide(st.m, e, e.r); const vira = (q = 9) => { e.a = giro(e.a + giro(para(e, h) - e.a) * (1 - exp(-dt * q))); }, anda = (x, z, k = 1) => { e.x += x * e.v * k * dt; e.z += z * e.v * k * dt; e.anda = k; }, segue = () => { let [x, z] = v ? [(h.x - e.x) / d, (h.z - e.z) / d] : desce(st.m, st.campo, e.x, e.z); anda(x, z); e.a = giro(e.a + giro(atan2(x, z) - e.a) * (1 - exp(-dt * 9))); };
  if (e.tipo === 'chefe') chefe(st, e, dt, ev, d, vira, segue);
  else if (e.est === 'arma') { e.t += dt; if (e.t < e.dur * .5 && e.tipo === 'arqueiro') vira(14); if (e.t >= e.dur) { e.est = 'segue'; const g = e.g;
      if (g === 'corte') { if (d < e.alcA + .45 && abs(giro(para(e, h) - e.a)) < 1) fereHeroi(st, e.d, ev, e); ev('ataca', e); e.cd = .55 + st.rnd() * .5; }
      if (g === 'flecha') { st.proj.push({ id: ++st.nid, x: e.x, z: e.z, a: e.a, v: 13.5, r: .3, d: e.d, t: 0, vida: 1.6 }); ev('flecha', e); e.cd = 1.7 + st.rnd(); } if (g === 'fogo') e.cd = 2.4 + st.rnd(); if (g === 'pancada') { ev('pancada', e); e.cd = 1.5; } if (g === 'explode') { e.hp = 0; ev('morre', e, 'explode'); st.mortos++; } } }
  else { const pode = e.cd <= 0 && v; if (e.tipo === 'esqueleto') { const al = F.alc + e.r + .1; if (d < al) { vira(); if (pode) { e.alcA = al; arma(e, e.elite ? .6 : .48, 'corte'); ev('prepAtaque', e); } } else segue(); }
    else if (e.tipo === 'diabrete') { if (d < F.alc && v) { arma(e, .62, 'explode'); st.avisos.push({ f: 'circ', x: e.x, z: e.z, r: 2.4, t: 0, dur: .62, d: e.d, dono: e.id }); ev('prepAtaque', e); } else segue(); }
    else if (e.tipo === 'bruto') { if (d < F.alc + e.r * .4) { vira(); if (pode) { vira(99); const D = e.elite ? .85 : 1; arma(e, D, 'pancada'); st.avisos.push({ f: 'circ', x: e.x + sin(e.a) * 2.1, z: e.z + cos(e.a) * 2.1, r: 2.6 * (e.elite ? 1.2 : 1), t: 0, dur: D, d: e.d, dono: e.id }); ev('prepAtaque', e); } } else segue(); }
    else { vira(); const lado = [cos(e.a) * e.lado, -sin(e.a) * e.lado]; if (!v || d > F.alc) segue(); else if (pode && d < F.alc) { if (e.tipo === 'arqueiro') arma(e, .62, 'flecha'); else { arma(e, .7, 'fogo'); st.avisos.push({ f: 'circ', x: h.x + sin(h.a) * h.anda * 2, z: h.z + cos(h.a) * h.anda * 2, r: 2, t: 0, dur: 1.15, d: e.d, dono: e.id, solto: true }); } ev('prepAtaque', e); } else if (d < 5.5) anda(-sin(e.a) * .8 + lado[0] * .4, -cos(e.a) * .8 + lado[1] * .4); else { anda(...lado, .4); if (st.rnd() < dt * .6) e.lado *= -1; } } }
  if (colide(st.m, e, e.r) && e.lado) if (st.rnd() < dt * 4) e.lado *= -1;
}
function chefe(st, e, dt, ev, d, vira, segue) {
  const h = st.h, fase = e.hp < e.hpM * .33 ? 2 : e.hp < e.hpM * .66 ? 1 : 0, aviso = o => st.avisos.push({ t: 0, d: e.d, dono: e.id, ...o });
  if (fase > e.fase && e.est === 'segue') { e.fase = fase; arma(e, 1, 'chama'); ev('fase', e); const n = 3 + st.prof + fase * 2; for (let i = 0; i < min(9, n); i++) { const a = i / n * PI * 2, p = { x: e.x + sin(a) * 6, z: e.z + cos(a) * 6 }; colide(st.m, p, .6); poeInimigo(st, i % 3 === 2 ? 'diabrete' : 'esqueleto', p.x, p.z, e.sala, null, true); } return; }
  if (e.est === 'arma') { e.t += dt; if (e.g === 'corre') { const k = 24; e.x += sin(e.a) * k * dt; e.z += cos(e.a) * k * dt; }
    if (e.g === 'anel' && e.t > e.prox) { e.prox += .42; const n = 13 + fase * 2, o = e.giros++ * .13; for (let i = 0; i < n; i++) st.proj.push({ id: ++st.nid, x: e.x, z: e.z, a: i / n * PI * 2 + o, v: 7.5, r: .38, d: e.d * .55, t: 0, vida: 2.6, fogo: true }); ev('flecha', e); }
    if (e.t >= e.dur) { if (e.g === 'mira') { arma(e, .48, 'corre'); ev('corre', e); return; } if (e.g === 'cone') ev('pancada', e); e.est = 'segue'; e.cd = [1.15, .85, .6][fase]; } return; }
  if (e.cd > 0 || d > 16) { if (d > 3.4) segue(); else vira(4); return; }
  vira(99); const op = d < 5.5 ? ['cone', 'cone', 'anel', 'chuva'] : ['mira', 'mira', 'anel', 'chuva']; let g = op[st.rnd() * 4 | 0]; if (g === e.ult) g = op[st.rnd() * 4 | 0]; e.ult = g;
  if (g === 'cone') { arma(e, .85, g); aviso({ f: 'cone', x: e.x, z: e.z, a: e.a, r: 6.4, ab: .85, dur: .85 }); } if (g === 'mira') { arma(e, .8, g); aviso({ f: 'linha', x: e.x, z: e.z, a: e.a, r: 13, l: 1.8, dur: .9 }); }
  if (g === 'anel') { arma(e, .55 + .42 * (2 + fase), g); e.prox = .6; } if (g === 'chuva') { arma(e, .8, g); for (let i = 0; i < 5 + fase * 2; i++) { const a = st.rnd() * 7, q = i ? 1.5 + st.rnd() * 5 : 0, x = h.x + sin(a) * q, z = h.z + cos(a) * q; if (livre(st.m, x, z)) aviso({ f: 'circ', x, z, r: 2.1, dur: 1.05 + i * .13, solto: true }); } } ev('prepAtaque', e);
}
const dentro = (q, o, r) => { const dx = o.x - q.x, dz = o.z - q.z, d = hypot(dx, dz); if (q.f === 'circ') return d < q.r + r; const a = giro(atan2(dx, dz) - q.a); if (q.f === 'cone') return d < q.r + r && (abs(a) < q.ab || d < 1.6); const f = d * cos(a); return f > -1 && f < q.r + r && abs(d * sin(a)) < q.l + r; };
// ---------- um passo ----------
export function passo(st, inp, dt, ev = () => {}) {
  st.t += dt; const h = st.h; if (!h.morto) heroi(st, inp, dt, ev); if ((st.tc -= dt) <= 0) { st.tc = .25; st.campo = campo(st.m, h.x, h.z, 45); const s = salaDe(st.m, h.x, h.z); if (s && !st.vistas.has(s.i)) { st.vistas.add(s.i); ev('sala', s); } }
  for (const e of st.ini) if (e.hp > 0) inimigo(st, e, dt, ev);
  // corpos não se atravessam
  const V = st.ini.filter(e => e.hp > 0 && e.est !== 'dorme'); for (let i = 0; i < V.length; i++) { const a = V[i]; for (let j = i + 1; j < V.length; j++) { const b = V[j], dx = b.x - a.x, dz = b.z - a.z, d = hypot(dx, dz), f = a.r + b.r - d; if (f <= 0 || d < .001) continue; const p = b.r * b.r / (a.r * a.r + b.r * b.r), q = a.tipo === 'chefe' ? 0 : b.tipo === 'chefe' ? 1 : p; a.x -= dx / d * f * q; a.z -= dz / d * f * q; b.x += dx / d * f * (1 - q); b.z += dz / d * f * (1 - q); }
    if (!['esq', 'sal', 'inv'].includes(h.acao?.tipo)) { const dx = a.x - h.x, dz = a.z - h.z, d = hypot(dx, dz), f = a.r + .45 - d; if (f > 0 && d > .001) { const q = a.tipo === 'chefe' ? 0 : .7; a.x += dx / d * f * q; a.z += dz / d * f * q; h.x -= dx / d * f * (1 - q); h.z -= dz / d * f * (1 - q); } } colide(st.m, a, a.r); } colide(st.m, h, .5);
  for (const q of [...st.avisos]) { if (q.fora) continue; q.t += dt; if (q.t < q.dur) continue; q.fora = true; if (q.meu) area(st, q.x, q.z, q.r, e => fere(st, e, q.d, ev, { emp: 7, tonto: .4, a: atan2(e.x - q.x, e.z - q.z) })); else if (dentro(q, h, .3) && !(h.alt > .8)) fereHeroi(st, q.d, ev, null); ev('estoura', q); } st.avisos = st.avisos.filter(q => !q.fora);
  for (const p of st.proj) { p.t += dt; p.x += sin(p.a) * p.v * dt; p.z += cos(p.a) * p.v * dt; if (p.t > p.vida || !livre(st.m, p.x, p.z)) { p.fora = true; continue; } if (p.meu) area(st, p.x, p.z, p.r, e => { if (!p.pegos.has(e.id)) { p.pegos.add(e.id); fere(st, e, p.d, ev, { emp: 4, a: p.a }); } }); else if (dist(p, h) < p.r + .45 && !(h.alt > .8)) { if (h.invul > 0) { fereHeroi(st, p.d, ev, null); continue; } p.fora = true; fereHeroi(st, p.d, ev, null); } } st.proj = st.proj.filter(p => !p.fora);
  for (const i of st.itens) { i.t += dt; if (i.t < .45 || h.morto || dist(i, h) > 1.5) continue; if (i.poc) { if (h.poc >= 5) continue; h.poc++; } else { if (h.bolsa.length >= 20) { h.bolsa.sort((a, b) => b.poder - a.poder); h.bolsa.pop(); } h.bolsa.push(i.it); } i.fora = true; ev('pega', h, i); } st.itens = st.itens.filter(i => !i.fora);
  if (st.portal) { st.portal.t += dt; if (!h.morto && !st.portal.usado && st.portal.t > 2 && dist(st.portal, h) < 1.4) { st.portal.usado = true; ev('desce', h); } }
  if (st.ini.length > 90) st.ini = st.ini.filter(e => e.hp > 0);
}
export function equipa(h, i) { const n = h.bolsa[i]; if (!n) return; const v = h.eq[n.e]; h.bolsa.splice(i, 1); if (v) h.bolsa.splice(i, 0, v); h.eq[n.e] = n; recalcula(h); }
export const descarta = (h, i) => { h.bolsa.splice(i, 1); };
export function sorteiaMelhorias(st) { const h = st.h, L = Object.keys(MELHORIAS).filter(k => (h.mel[k] || 0) < MELHORIAS[k].max), o = []; while (o.length < 3 && L.length) o.push(L.splice(st.rnd() * L.length | 0, 1)[0]); return o; }
export function escolhe(h, k) { if (h.pontos < 1) return; h.pontos--; h.mel[k] = (h.mel[k] || 0) + 1; recalcula(h); if (k === 'folego') h.esq = min(h.A.esq, h.esq + 1); }
export function renasce(st) { const h = st.h; Object.assign(h, { x: st.m.inicio.cx, z: st.m.inicio.cz, hp: h.A.vida, morto: false, acao: null, invul: 2, cura: 0, alt: 0, poc: max(h.poc, 2) }); st.proj = []; st.avisos = []; for (const e of st.ini) if (e.hp > 0) { e.est = 'dorme'; if (e.tipo === 'chefe') { e.hp = e.hpM; e.fase = 0; } } }
export const guarda = h => ({ nivel: h.nivel, xp: h.xp, pontos: h.pontos, mel: h.mel, eq: h.eq, bolsa: h.bolsa, poc: h.poc });
