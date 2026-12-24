// Regras do jogo: herói, inimigos, golpes, itens. Sem desenho nem som, para poder ser testado.
import { geraMapa, livre, visao, campo, desce, colide, salaDe, cel, N, T } from './mapa.js'; import { preparaChama, passoChama, forca, faixa, CUSTO } from './chama.js'; import { criaItem, itemValido, MELHORIAS } from './itens.js';
const { sin, cos, hypot, atan2, min, max, abs, exp, PI, round } = Math, lim = (v, a, b) => max(a, min(b, v));
export const giro = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; };
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z), para = (a, b) => atan2(b.x - a.x, b.z - a.z);
export const RECESQ = 1.7, PODERES = { sal: { n: 'Salto', niv: 1, t: 'Pula no alvo e abala quem estiver em volta.' }, giro: { n: 'Redemoinho', niv: 3, t: 'Gira e corta tudo ao redor enquanto você anda.' }, luz: { n: 'Clarão', niv: 5, t: 'Afasta e atordoa todos, apaga flechas e cura um pouco.' } };
export const TIPOS = {
  esqueleto: { n: 'Ossada', hp: 52, d: 21, v: 4.4, r: .5, alc: 1.5, xp: 8 }, arqueiro: { n: 'Arqueiro', hp: 34, d: 15, v: 3.2, r: .5, alc: 10, xp: 9 }, diabrete: { n: 'Diabrete', hp: 22, d: 30, v: 5.8, r: .4, alc: 1.6, xp: 6 },
  bruto: { n: 'Bruto', hp: 190, d: 52, v: 3, r: .95, alc: 2.7, xp: 22 }, xama: { n: 'Herege', hp: 58, d: 26, v: 2.8, r: .5, alc: 11, xp: 14 }, chefe: { n: 'Guardião', hp: 4300, d: 56, v: 3.6, r: 1.6, alc: 4, xp: 160 }, sombra: { n: 'Sombra', hp: 30, d: 15, v: 5, r: .45, alc: 1.5, xp: 2 },
};
export const ELITES = { veloz: 'Veloz', brasa: 'Flamejante', escudo: 'Blindado' }, CHEFES = ['Mórbius, o Carcereiro', 'A Sombra do Claustro', 'Azarel, Rei das Cinzas', 'O Colosso Esquecido'];
export const xpPara = n => round(55 * 1.27 ** (n - 1));
export const novoHeroi = () => ({ nivel: 1, xp: 0, pontos: 0, mel: {}, eq: { arma: null, arm: null, anel: null }, bolsa: [], poc: 3, poder: 'sal', dicas: {} });
export function atributos(h) {
  const S = { dano: 0, vida: 0, crit: 0, critd: 0, velAtq: 0, vel: 0, furia: 0, recarga: 0 }, m = k => h.mel[k] || 0; for (const i of Object.values(h.eq)) if (i) for (const [a, v] of Object.entries(i.st)) S[a] += v; const e = h.eq;
  return { dano: (9 + h.nivel * 1.7 + (e.arma?.base || 0)) * (1 + S.dano / 100) * (1 + m('forca') * .12), vida: round((105 + h.nivel * 13 + S.vida + (e.anel?.base || 0)) * (1 + m('vigor') * .15)), arm: e.arm?.base || 0, crit: min(.75, .06 + S.crit / 100 + m('precisao') * .06), critd: 1.6 + S.critd / 100, velAtq: 1 + S.velAtq / 100, vel: 6.6 * (1 + S.vel / 100 + m('passo') * .07), furia: 1 + S.furia / 100 + m('furia') * .25, rec: max(.4, (1 - min(.4, S.recarga / 100)) * .9 ** m('pressa')), area: 1 + m('alcance') * .12, sede: m('sede') * .02, esp: m('espinhos') * .5, esq: 1 + m('folego'), asp: new Set(Object.values(e).filter(i => i?.asp).map(i => i.asp)) };
}
// Gerador com semente: o mesmo número refaz o mesmo andar, com os mesmos inimigos
export const semente = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function poeCandeias(st) { // uma no começo, uma antes do chefe e algumas no caminho, sempre num canto fora dos corredores
  const { m, rnd } = st, resto = m.salas.filter(s => s !== m.chefe && s !== m.inicio && s !== m.perto).sort((a, b) => a.dist - b.dist), quer = [m.inicio, m.perto]; for (let k = 0, n = max(1, round(resto.length / 3)); k < n; k++) quer.push(resto[min(resto.length - 1, (k + rnd()) * resto.length / n | 0)]);
  st.cand = [...new Set(quer)].map((s, i) => { const L = [[1, 1], [s.w - 2, 1], [1, s.h - 2], [s.w - 2, s.h - 2]].map(([u, v]) => [s.x + u, s.z + v]).filter(([a, b]) => m.chao[b * N + a] === 1), F = L.filter(([a, b]) => !m.corr[b * N + a]), Q = F.length ? F : L, [a, b] = Q[rnd() * Q.length | 0] || [s.ci, s.cj]; return { i, x: (a + .5) * T, z: (b + .5) * T, acesa: i === 0, dentro: false }; });
}
export const guardaFase = st => ({ v: 1, sem: st.sem, mortos: [...st.idsMortos], acesas: st.cand.filter(c => c.acesa).map(c => c.i), ponto: st.ponto, vistas: [...st.vistas], itens: st.itens.map(({ x, z, it, poc }) => ({ x, z, it, poc })) });
export const faseValida = f => !!f && f.v === 1 && Number.isInteger(f.sem) && ['mortos', 'acesas', 'vistas', 'itens'].every(k => Array.isArray(f[k])) && Number.isInteger(f.ponto) && f.itens.every(i => Number.isFinite(i.x) && Number.isFinite(i.z) && (i.poc || itemValido(i.it)));
export const noPonto = st => { const c = st.cand[st.ponto] || st.cand[0], s = salaDe(st.m, c.x, c.z), a = para(c, { x: s.cx, z: s.cz }); return { x: c.x + sin(a) * 1.7, z: c.z + cos(a) * 1.7, a }; };
export function novaFase(her, prof = 1, rnd = Math.random, salvo = null, chama = false) {
  const m = geraMapa(rnd, prof), st = { m, prof, rnd, t: 0, ini: [], proj: [], avisos: [], ondas: [], itens: [], nid: 0, portal: null, campo: null, tc: 0, vistas: new Set([m.inicio.i]), mortos: 0 };
  const h = st.h = Object.assign({}, her, { x: m.inicio.cx, z: m.inicio.cz, a: PI * .75, fur: 0, contra: 0, buf: 0, esq: 1, esqT: 0, acao: null, invul: 0, combo: 0, comboT: 0, fila: null, dor: 0, cura: 0, morto: false, anda: 0, giro: 0, ultDano: 9 }); recalcula(h); h.hp = h.A.vida; h.esq = h.A.esq;
  for (const s of m.salas) { if (s === m.inicio) continue; if (s === m.chefe) { poeInimigo(st, 'chefe', s.cx, s.cz, s.i); continue; }
    const n = 5 + min(5, prof) * .5 + rnd() * 3 + min(2, s.w * s.h / 60) | 0, p = [['esqueleto', 5], ['arqueiro', 2.2], ['diabrete', prof > 1 || s.dist > 1 ? 2 : 0], ['bruto', prof > 1 || s.dist > 1 ? 1 : 0], ['xama', prof > 1 || s.dist > 2 ? 1.2 : 0]], tot = p.reduce((a, b) => a + b[1], 0);
    const max1 = { arqueiro: 2, xama: 1, bruto: 1, diabrete: 3 }; for (let k = 0; k < n; k++) { let r = rnd() * tot, tipo = p.find(q => (r -= q[1]) < 0)?.[0] || 'esqueleto'; if (tipo in max1 && max1[tipo]-- <= 0) tipo = 'esqueleto'; const q = lugar(st, s); poeInimigo(st, tipo, q.x, q.z, s.i); }
    if (rnd() < .38 + prof * .04) { const q = lugar(st, s), E = Object.keys(ELITES); poeInimigo(st, rnd() < .5 ? 'bruto' : 'esqueleto', q.x, q.z, s.i, E[rnd() * E.length | 0]); } }
  poeCandeias(st); if (chama) preparaChama(st); st.ponto = 0; st.idsMortos = new Set();
  if (salvo) { st.idsMortos = new Set(salvo.mortos); st.ini = st.ini.filter(e => !st.idsMortos.has(e.id)); for (const c of st.cand) c.acesa = c.i === 0 || salvo.acesas.includes(c.i); st.ponto = st.cand[salvo.ponto]?.acesa ? salvo.ponto : 0; for (const i of salvo.vistas) if (m.salas[i]) st.vistas.add(i); st.itens = salvo.itens.map(i => ({ id: ++st.nid, t: 1, x: i.x, z: i.z, ...(i.poc ? { poc: 1 } : { it: i.it }) })); if (!st.ini.some(e => e.tipo === 'chefe')) st.portal = { x: m.chefe.cx, z: m.chefe.cz, t: 0 }; }
  Object.assign(h, noPonto(st)); (st.cand[st.ponto]).dentro = true; return st;
}
const lugar = (st, s) => { for (let t = 0; t < 40; t++) { const x = (s.x + 1.2 + st.rnd() * (s.w - 2.4)) * T, z = (s.z + 1.2 + st.rnd() * (s.h - 2.4)) * T; if (livre(st.m, x, z)) return { x, z }; } return { x: s.cx, z: s.cz }; };
export function poeInimigo(st, tipo, x, z, sala, elite = null, acordado = false) {
  const F = TIPOS[tipo], k = 1.95 ** (st.prof - 1), e = { id: ++st.nid, tipo, elite, x, z, a: st.rnd() * 7, r: F.r * (elite ? 1.3 : 1), hp: F.hp * k * (elite ? 4.2 : 1), d: F.d * 1.85 ** (st.prof - 1) * (elite ? 1.3 : 1), v: F.v * (elite === 'veloz' ? 1.45 : 1) * (.92 + st.rnd() * .16), est: acordado ? 'segue' : 'dorme', t: 0, cd: st.rnd() * 1.2, tonto: 0, dor: 0, vx: 0, vz: 0, sala, esc: 0, cdE: 3, giros: 0, fase: 0, nasce: acordado ? .5 : 0, lado: st.rnd() < .5 ? -1 : 1 }; e.hpM = e.hp; e.post = 0; e.postM = tipo === 'chefe' ? 150 : elite ? 75 : tipo === 'bruto' ? 50 : 0; if (tipo === 'chefe') e.nome = CHEFES[(st.prof - 1) % 4]; else if (elite) e.nome = `${F.n} ${ELITES[elite]}`; st.ini.push(e); return e;
}
export function recalcula(h) { const v = h.A?.vida; h.A = atributos(h); if (v && h.hp) h.hp = min(h.A.vida, h.hp * h.A.vida / v); h.esq = min(h.esq ?? 1, h.A.esq); }
// ---------- dano ----------
function fere(st, e, base, ev, { emp = 0, a = null, tonto = 0, hab = '', furia = 0, post = 0 } = {}) {
  if (e.hp <= 0 || e.nasce > 0) return false; const h = st.h, A = h.A, crit = st.rnd() < A.crit; let d = base * (.9 + st.rnd() * .2) * (crit ? A.critd : 1); if (e.esc > 0) d *= .25; if (e.queb > 0) d *= 1.35; if (st.ch) d *= forca(h.fur) * (e.somb ? .45 : 1); e.hp -= d; if (e.imortal) e.hp = max(1, e.hp); e.dor = .14; const F = e.tipo === 'chefe' ? 0 : e.elite || e.tipo === 'bruto' ? .35 : 1, ang = a ?? para(h, e); e.vx += sin(ang) * emp * F; e.vz += cos(ang) * emp * F;
  if (tonto && e.tipo !== 'chefe' && !(e.est === 'arma' && tonto < .4)) { e.tonto = max(e.tonto, tonto * (e.elite ? .5 : 1)); cancela(st, e); } if (e.postM && !e.queb && e.est !== 'dorme' && (e.post += post) >= e.postM && e.hp > 0) { e.post = 0; e.queb = e.tipo === 'chefe' ? 3.4 : 2.6; e.est = 'segue'; e.cd = .5; ev('quebra', e); } acorda(st, e, ev); if (A.sede) h.hp = min(A.vida, h.hp + d * A.sede); if (furia && !st.ch) h.fur = min(100, h.fur + furia * A.furia); ev('acerta', e, { d: max(1, round(d)), crit, bloq: e.esc > 0, somb: e.somb }); if (e.hp <= 0) morre(st, e, ev, hab); return true;
}
function cancela(st, e) { if (e.est === 'arma' && !e.postM) { e.est = 'segue'; e.cd = .5; } }
function acorda(st, e, ev) { if (e.est !== 'dorme') return; if (e.tipo === 'chefe') ev('chefe', e); for (const q of st.ini) if (q.sala === e.sala && q.est === 'dorme') { q.est = 'segue'; q.cd = .3 + st.rnd() * .9; } }
function morre(st, e, ev, hab) {
  e.hp = 0; st.mortos++; st.idsMortos.add(e.id); if (e.treino) { ev('morre', e, hab); return; } if (st.ch && e.tipo !== 'sombra') st.h.fur = min(100, st.h.fur + 1.5 * st.h.A.furia); const h = st.h, sorte = st.ch && faixa(h.fur) < 2 ? 2.6 : 1, c = e.tipo === 'chefe'; ev('morre', e, hab); if (hab === 'contra' && h.A.asp.has('cacador')) h.esq = min(h.A.esq, h.esq + 1);
  h.xp += TIPOS[e.tipo].xp * 1.22 ** (st.prof - 1) * (e.elite ? 4 : 1); while (h.xp >= xpPara(h.nivel)) { h.xp -= xpPara(h.nivel); h.nivel++; h.pontos++; recalcula(h); h.hp = h.A.vida; ev('nivel', h); }
  const nv = st.prof * 2 - 1 + (h.nivel >> 2), cai = o => { const a = st.rnd() * 7, d = .6 + st.rnd() * 1.2, p = { x: e.x + sin(a) * d, z: e.z + cos(a) * d }; colide(st.m, p, .5); if (!livre(st.m, p.x, p.z) || !visao(st.m, e.x, e.z, p.x, p.z)) { p.x = e.x; p.z = e.z; } st.itens.push({ id: ++st.nid, x: p.x, z: p.z, t: 0, ...o }); };
  if (c) { cai({ it: criaItem(st.rnd, nv + 1, { minRar: 3 }) }); cai({ it: criaItem(st.rnd, nv, { minRar: 1 }) }); cai({ it: criaItem(st.rnd, nv, { minRar: 1 }) }); cai({ poc: 1 }); for (const q of st.ini) if (q.hp > 0 && q.sala === e.sala) { q.hp = 0; st.idsMortos.add(q.id); ev('morre', q, ''); } st.portal = { x: st.m.chefe.cx, z: st.m.chefe.cz, t: 0 }; for (const p of st.proj) if (!p.meu) p.fora = true; st.ondas = []; ev('portal', st.portal); }
  else if (e.elite) { cai({ it: criaItem(st.rnd, nv, { minRar: 1 }) }); if (st.rnd() < .5) cai({ poc: 1 }); } else { if (st.rnd() < .085 * sorte) cai({ it: criaItem(st.rnd, nv, { minRar: sorte > 1 && st.rnd() < .5 ? 1 : 0 }) }); if (st.rnd() < .07) cai({ poc: 1 }); }
  if (e.elite === 'brasa') for (let i = 0; i < 8; i++) fogo(st, e, i / 8 * PI * 2, 5.5);
}
function fereHeroi(st, d, ev, de) {
  const h = st.h; if (h.morto) return; if (h.invul > 0) { perfeita(st, de, ev); return; } const A = h.A; d *= 1 - A.arm / (A.arm + 60 + st.prof * 22); if (h.acao?.tipo === 'giro') d *= .75; h.hp -= d; if (st.treino) h.hp = max(h.hp, A.vida * .4); h.dor = .25; h.ultDano = 0; if (st.ch) h.fur = max(0, h.fur - 6); ev('ferido', h, round(d)); if (A.esp && de && dist(de, h) < 3.5) fere(st, de, d * A.esp * 2, ev); if (h.hp <= 0) { h.hp = 0; h.morto = true; h.acao = null; ev('morreu', h); }
}
const area = (st, x, z, r, f) => { for (const e of [...st.ini]) if (e.hp > 0 && hypot(e.x - x, e.z - z) < r + e.r) f(e); };
// ---------- herói ----------
export const maisPerto = (st, r, a = null) => { let b = null, m = 1e9; const h = st.h; for (const e of st.ini) { if (e.hp <= 0 || e.nasce > 0) continue; const d = dist(h, e) - e.r, c = d + (a === null ? 0 : abs(giro(para(h, e) - a)) * 1.2); if (d < r && c < m && visao(st.m, h.x, h.z, e.x, e.z)) { m = c; b = e; } } return b; };
function rumo(st, o, x, z, r, guarda) { if (visao(st.m, o.x, o.z, x, z, r * .9)) { const d = hypot(x - o.x, z - o.z) || 1; return [(x - o.x) / d, (z - o.z) / d]; } const k = cel(z) * N + cel(x); if (guarda.k !== k) { guarda.k = k; guarda.D = campo(st.m, x, z, 999); } return desce(st.m, guarda.D, o.x, o.z); }
export { salaDe }; const LUZ = 50;
export const poderes = h => Object.keys(PODERES).filter(k => h.nivel >= PODERES[k].niv);
// Esquivar no instante do golpe: ganha luz e abre o contragolpe
function perfeita(st, de, ev) { const h = st.h; if (!(h.janela > 0)) return; h.janela = 0; h.contra = 2; h.contraId = de?.id ?? null; h.fur = min(100, h.fur + (st.ch ? 7 : 15) * h.A.furia); ev('perfeita', h, de); }
function heroi(st, inp, dt, ev) {
  const h = st.h, A = h.A; for (const k of ['invul', 'dor', 'comboT', 'contra', 'buf', 'janela']) h[k] = max(0, (h[k] || 0) - dt); if (!h.comboT) h.combo = 0; h.ultDano += dt;
  if (h.esq < A.esq) { h.esqT += dt; if (h.esqT >= RECESQ * A.rec) { h.esqT = 0; h.esq++; } } if (h.cura > 0) { const q = min(h.cura, A.vida * .4 * dt); h.cura -= q; h.hp = min(A.vida, h.hp + q); }
  for (const k of ['esq', 'pod', 'poc']) if (inp[k]) h.fila = { k, t: .25 }; if (h.fila && (h.fila.t -= dt) < 0) h.fila = null;
  // mira: no toque, gruda no alvo atual até ele cair, fugir ou o polegar apontar para outro lado
  const anda = inp.mx || inp.mz, viraP = anda ? atan2(inp.mx, inp.mz) : h.a, ac = h.acao; let alvo;
  if (inp.auto) { alvo = st.ini.find(e => e.id === h.alvoId && e.hp > 0); if (!alvo || dist(h, alvo) - alvo.r > 5 || anda && abs(giro(para(h, alvo) - viraP)) > 1.2 || !visao(st.m, h.x, h.z, alvo.x, alvo.z)) alvo = maisPerto(st, 9, viraP); h.alvoId = alvo?.id ?? null; } else alvo = st.ini.find(e => e.id === inp.alvo && e.hp > 0);
  let mira = inp.auto ? alvo ? para(h, alvo) : viraP : inp.mira ? atan2(inp.mira.x - h.x, inp.mira.z - h.z) : h.a; if (inp.atacar) { h.buf = .22; h.bufA = mira; } else if (h.buf > 0 && !inp.auto) mira = h.bufA;
  if (h.fila?.k === 'poc') { h.fila = null; if (h.poc > 0 && h.hp < A.vida) { h.poc--; h.cura += A.vida * .45; ev('pocao', h); if (A.asp.has('sentinela')) { area(st, h.x, h.z, 5, e => fere(st, e, A.dano * .6, ev, { emp: 6, tonto: 1.2, post: 20 })); ev('onda', h, { r: 5, c: '#ffe9b0' }); } } }
  const preso = ['sal', 'final', 'contra', 'luz'].includes(ac?.tipo);
  if (h.fila && !preso) { const k = h.fila.k;
    if (k === 'esq') { if (ac?.tipo !== 'esq') { h.fila = null; if (h.esq > 0) { h.esq--; h.janela = .45; h.esqDe = { x: h.x, z: h.z }; const a = anda ? viraP : inp.auto ? h.a : mira; h.acao = { tipo: 'esq', t: 0, dur: .3, a }; h.a = a; h.invul = max(h.invul, .36); if (A.asp.has('brasa')) st.avisos.push({ x: h.x, z: h.z, r: 3 * A.area, t: 0, dur: .55, d: A.dano * 1.6 }); ev('esquiva', h); } } }
    else if (!ac || ac.tipo === 'golpe' && ac.feito) { h.fila = null; const p = poderes(h).includes(h.poder) ? h.poder : 'sal'; const custo = st.ch ? CUSTO : LUZ; if (h.fur < custo) ev('semLuz', h); else { h.fur -= custo; h.a = mira; ev('poder', h, p);
      if (p === 'giro') h.acao = { tipo: 'giro', t: 0, tic: 0, dur: 1.5 }; if (p === 'luz') { h.acao = { tipo: 'luz', t: 0, dur: .6 }; h.invul = max(h.invul, .6); }
      if (p === 'sal') { const o = inp.auto ? alvo || { x: h.x + sin(h.a) * 4, z: h.z + cos(h.a) * 4 } : inp.mira || h; let q = { x: h.x, z: h.z }; for (let u = min(9.5, dist(h, o)); u > 0; u -= .4) { const c = { x: h.x + sin(mira) * u, z: h.z + cos(mira) * u }; if (livre(st.m, c.x, c.z)) { q = c; break; } } colide(st.m, q, .55); h.acao = { tipo: 'sal', t: 0, dur: .52, de: { x: h.x, z: h.z }, ate: q }; h.invul = max(h.invul, .56); } } } }
  let mx = inp.mx || 0, mz = inp.mz || 0, vel = A.vel, quer = h.buf > 0; const alc = 2.5 * A.area;
  if (!anda) { const longe = alvo && (h.contra > 0 ? 7 : alc + alvo.r - .5); if (alvo && inp.atacar && dist(h, alvo) > longe && !inp.parado) { [mx, mz] = rumo(st, h, alvo.x, alvo.z, .5, h.g1 ??= {}); quer = false; } else if (inp.destino && !inp.atacar && hypot(inp.destino.x - h.x, inp.destino.z - h.z) > .35) [mx, mz] = rumo(st, h, inp.destino.x, inp.destino.z, .5, h.g2 ??= {}); }
  if (!h.acao && quer) { h.buf = 0; const cai = st.ini.find(e => e.hp > 0 && e.queb > .3 && dist(h, e) - e.r < 3.6), ca = h.contra > 0 && (st.ini.find(e => e.id === h.contraId && e.hp > 0 && dist(h, e) - e.r < 7 && visao(st.m, h.x, h.z, e.x, e.z)) || maisPerto(st, 7, mira));
    if (cai) { h.a = para(h, cai); h.acao = { tipo: 'final', t: 0, dur: .85, id: cai.id }; h.invul = max(h.invul, .9); ev('preFinal', h, cai); }
    else if (ca) { h.contra = 0; h.a = para(h, ca); h.acao = { tipo: 'contra', t: 0, dur: .34, v: max(0, dist(h, ca) - ca.r - 1.1) / .17 }; h.invul = max(h.invul, .34); ev('contra', h); }
    else { h.combo = h.comboT > 0 ? h.combo % 3 + 1 : 1; h.a = mira; h.acao = { tipo: 'golpe', t: 0, dur: [0, .38, .38, .62][h.combo] / A.velAtq, n: h.combo, feito: false }; h.comboT = 1.1; ev('golpe', h, h.combo); } }
  const q = h.acao; let fx = 0, fz = 0; if (q) { q.t += dt; const u = q.t / q.dur, vai = v => { fx = sin(h.a) * v; fz = cos(h.a) * v; };
    // 1 e 2: cortes largos, um para cada lado. 3: pancada reta, estreita, longa e pesada
    if (q.tipo === 'golpe') { const f = q.n === 3; vel *= f ? .12 : .3; if (u < .45) { const e = maisPerto(st, 3.4, h.a); vai(!e || dist(h, e) - e.r > .9 ? f ? 6.5 : 4 : 0); } if (!q.feito && u >= .45) { q.feito = true; let n = 0; const lado = [0, .8, -.8, 0][q.n]; area(st, h.x, h.z, f ? alc * 1.35 : alc, e => { if (abs(giro(para(h, e) - h.a)) < (f ? .55 : 1.1) || dist(h, e) < e.r + .7) n += fere(st, e, A.dano * (f ? 2 : 1), ev, { emp: f ? 13 : 4, tonto: f ? .5 : .2, furia: f ? 9 : 6, a: h.a + lado, post: f ? 8 : 2.5, hab: 'golpe' }); }); ev('corte', h, { n, f }); if (f && A.asp.has('lume')) st.proj.push({ id: ++st.nid, meu: true, luz: true, x: h.x, z: h.z, a: h.a, v: 17, r: 1.1, d: A.dano * 1.2, t: 0, vida: .6, pegos: new Set() }); } }
    if (q.tipo === 'contra') { mx = mz = 0; if (q.t < .17) vai(q.v); if (!q.feito && q.t >= .17) { q.feito = true; let n = 0; area(st, h.x, h.z, alc * 1.2, e => { if (abs(giro(para(h, e) - h.a)) < 1.2) n += fere(st, e, A.dano * 2.8, ev, { emp: 9, tonto: 1, furia: 8, post: 42, hab: 'contra' }); }); ev('corteContra', h, { n }); } }
    if (q.tipo === 'final') { mx = mz = 0; const e = st.ini.find(e => e.id === q.id); if (e && u < .5 && dist(h, e) - e.r > 1) vai(9); if (!q.feito && u >= .55) { q.feito = true; if (e?.hp > 0) { fere(st, e, A.dano * 6, ev, { emp: 12, hab: 'final', furia: 25 }); e.queb = min(e.queb, .25); } ev('final', h, e); } }
    if (q.tipo === 'giro') { vel *= .9; if ((q.tic -= dt) <= 0) { q.tic = .22; let n = 0; area(st, h.x, h.z, 2.8 * A.area, e => { n += fere(st, e, A.dano * .75, ev, { emp: A.asp.has('vortice') ? 0 : 1.5, tonto: .15, post: 3, hab: 'giro' }); }); ev('gira', h, n); } if (A.asp.has('vortice')) area(st, h.x, h.z, 6.5, e => { if (e.tipo !== 'chefe' && dist(h, e) > 1.6) { const a = para(e, h); e.vx += sin(a) * 26 * dt; e.vz += cos(a) * 26 * dt; } }); }
    if (q.tipo === 'esq') { mx = mz = 0; const k = 20 * (1.25 - .5 * u); fx = sin(q.a) * k; fz = cos(q.a) * k; }
    if (q.tipo === 'sal') { mx = mz = 0; const k = min(1, u); h.x = q.de.x + (q.ate.x - q.de.x) * k; h.z = q.de.z + (q.ate.z - q.de.z) * k; h.alt = sin(k * PI) * 3; if (u >= 1) { h.alt = 0; const r = 3.7 * A.area; area(st, h.x, h.z, r, e => fere(st, e, A.dano * 2.6, ev, { emp: 8, tonto: 1, post: 24, hab: 'sal' })); ev('impacto', h, { r }); if (A.asp.has('eco')) st.avisos.push({ x: h.x, z: h.z, r: r * 1.15, t: 0, dur: .7, d: A.dano * 1.7 }); } }
    if (q.tipo === 'luz') { vel = 0; if (!q.feito && u > .45) { q.feito = true; const r = 7.5 * A.area; area(st, h.x, h.z, r, e => fere(st, e, A.dano * 1.9, ev, { emp: 11, tonto: 1.8, post: 28, hab: 'luz' })); h.hp = min(A.vida, h.hp + A.vida * .15); st.proj = st.proj.filter(p => p.meu); ev('clarao', h, { r }); } }
    if (q.t >= q.dur) h.acao = null; }
  const m = hypot(mx, mz); if (m > 0) { const k = max(1, m); mx /= k; mz /= k; if (!h.acao || h.acao.tipo === 'giro') h.a = giro(h.a + giro(atan2(mx, mz) - h.a) * (1 - exp(-dt * 18))); } h.anda += (min(1, m) - h.anda) * (1 - exp(-dt * 14));
  if (h.acao?.tipo !== 'sal') { const n = 2; for (let i = 0; i < n; i++) { h.x += (mx * vel + fx) * dt / n; h.z += (mz * vel + fz) * dt / n; colide(st.m, h, .5); } }
}
// ---------- inimigos ----------
// Todo golpe tem preparo; TRAVA segundos antes de bater a arma brilha e a direção não muda mais
const TRAVA = .34, arma = (e, t, g) => { e.est = 'arma'; e.t = 0; e.dur = t; e.g = g; e.tr = false; }, CORPO = ['sombra', 'esqueleto', 'bruto', 'diabrete'];
const vaga = (st, e) => { const c = CORPO.includes(e.tipo); return st.ini.filter(q => q.hp > 0 && q.est === 'arma' && q.tipo !== 'chefe' && CORPO.includes(q.tipo) === c).length < (st.prof > 2 ? 3 : 2); };
function golpeia(st, e, r, ab, d, ev) { const h = st.h, q = dist(e, h); if (q < r + .45 && (abs(giro(para(e, h) - e.a)) < ab || q < e.r + .6)) fereHeroi(st, d, ev, e); else if (h.janela > 0 && dist(e, h.esqDe) < r + 1) perfeita(st, e, ev); }
const fogo = (st, e, a, v = 7) => st.proj.push({ id: ++st.nid, x: e.x, z: e.z, a, v, r: .38, d: e.d * .7, t: 0, vida: 2.4, fogo: true });
function inimigo(st, e, dt, ev) {
  const h = st.h, F = TIPOS[e.tipo]; for (const k of ['dor', 'tonto', 'esc', 'nasce', 'queb', 'pausa']) e[k] = max(0, (e[k] || 0) - dt); e.post = max(0, e.post - 3 * dt); const d = dist(e, h);
  if (e.est === 'dorme') { if (!st.treino && !(st.ch && !st.ch.pegou) && d < 11.5 && !h.morto && visao(st.m, e.x, e.z, h.x, h.z)) acorda(st, e, ev); return; }
  const at = exp(-dt * 9); e.x += e.vx * dt; e.z += e.vz * dt; e.vx *= at; e.vz *= at; e.anda = 0; if (e.tonto > 0 || e.nasce > 0 || e.queb > 0 || e.pausa > 0) { colide(st.m, e, e.r); return; } e.cd -= dt; const v = visao(st.m, e.x, e.z, h.x, h.z);
  if (e.elite && e.est !== 'arma') { e.cdE -= dt; if (e.cdE <= 0 && d < 12 && v) { if (e.elite === 'escudo') { e.cdE = 8; e.esc = 2.6; ev('blinda', e); } if (e.elite === 'brasa') { e.cdE = 4; for (const o of [-.35, 0, .35]) fogo(st, e, para(e, h) + o); ev('flecha', e); } } }
  if (h.morto) { e.est = 'segue'; return colide(st.m, e, e.r); } const vira = (q = 9) => { e.a = giro(e.a + giro(para(e, h) - e.a) * (1 - exp(-dt * q))); }, anda = (x, z, k = 1) => { e.x += x * e.v * k * dt; e.z += z * e.v * k * dt; e.anda = k; }, segue = () => { let [x, z] = v ? [(h.x - e.x) / d, (h.z - e.z) / d] : desce(st.m, st.campo, e.x, e.z); anda(x, z); e.a = giro(e.a + giro(atan2(x, z) - e.a) * (1 - exp(-dt * 9))); }, ronda = (rec = 0) => { vira(); anda(cos(e.a) * e.lado * .6 - sin(e.a) * rec, -sin(e.a) * e.lado * .6 - cos(e.a) * rec, .45); if (st.rnd() < dt * .6) e.lado *= -1; };
  if (e.est === 'arma') { e.t += dt; if (!e.tr) { vira(e.tipo === 'chefe' ? 5 : 8); if (e.t >= e.dur - TRAVA && e.g !== 'corre' && e.g !== 'chama') { e.tr = true; ev('brilho', e); } } }
  if (e.tipo === 'chefe') chefe(st, e, dt, ev, d, vira, segue);
  else if (e.est === 'arma') { if (e.t >= e.dur) { e.est = 'segue'; const g = e.g;
      if (g === 'corte') { golpeia(st, e, e.r + 1.7, 1, e.d, ev); ev('ataca', e); e.cd = .6 + st.rnd() * .6; e.pausa = .3; }
      if (g === 'pancada') { golpeia(st, e, e.r + 2.9, .75, e.d, ev); ev('pancada', e); e.cd = 1.2; e.pausa = .9; }
      if (g === 'flecha') { st.proj.push({ id: ++st.nid, x: e.x, z: e.z, a: e.a, v: 13.5, r: .3, d: e.d, t: 0, vida: 1.6 }); ev('flecha', e); e.cd = 1.7 + st.rnd(); } if (g === 'fogo') { for (const o of st.prof > 1 ? [-.3, 0, .3] : [0]) fogo(st, e, e.a + o, 7.5); ev('flecha', e); e.cd = 2 + st.rnd(); }
      if (g === 'explode') { golpeia(st, e, 2.4, 7, e.d, ev); e.hp = 0; st.idsMortos.add(e.id); ev('morre', e, 'explode'); st.mortos++; } } }
  else { const pode = e.cd <= 0 && v && vaga(st, e);
    if (CORPO.includes(e.tipo)) { const al = e.r + { sombra: 1.3, esqueleto: 1.35, bruto: 2.1, diabrete: 1.3 }[e.tipo]; if (d < al && v) { if (pode) { arma(e, { sombra: .6, esqueleto: e.elite ? .7 : .6, bruto: .95, diabrete: .62 }[e.tipo], { sombra: 'corte', esqueleto: 'corte', bruto: 'pancada', diabrete: 'explode' }[e.tipo]); ev('prepAtaque', e); } else ronda(e.cd <= 0 ? .8 : .15); } else if (v && d < 3.6 && e.cd <= 0 && !vaga(st, e)) ronda(); else segue(); }
    else { vira(); if (!v || d > F.alc) segue(); else if (pode) { arma(e, .7, e.tipo === 'arqueiro' ? 'flecha' : 'fogo'); ev('prepAtaque', e); } else if (d < 5.5) ronda(.8); else ronda(); } }
  if (colide(st.m, e, e.r) && st.rnd() < dt * 4) e.lado *= -1;
}
// O chefe se lê pelo corpo: espada de lado = varrida, espada no alto = pancada reta, agachado = investida, espada cravada = onda
function chefe(st, e, dt, ev, d, vira, segue) {
  const h = st.h, fase = e.hp < e.hpM * .33 ? 2 : e.hp < e.hpM * .66 ? 1 : 0, prep = (g, t) => { arma(e, t * (fase ? .9 + st.rnd() * .35 : 1), g); ev('prepAtaque', e); }, fim = (p, cd = [.7, .45, .25][fase]) => { e.est = 'segue'; e.pausa = p; e.cd = cd; }, onda = () => { st.ondas.push({ id: ++st.nid, x: e.x, z: e.z, r: 1.5, v: 8.5, max: 15, d: e.d * .7, de: e.id }); ev('ondaChefe', e); };
  if (fase > e.fase && e.est === 'segue') { e.fase = fase; arma(e, 1, 'chama'); ev('fase', e); const n = min(6, 1 + st.prof + fase); for (let i = 0; i < n; i++) { const a = i / n * PI * 2, p = { x: e.x + sin(a) * 6, z: e.z + cos(a) * 6 }; colide(st.m, p, .6); if (!livre(st.m, p.x, p.z)) { p.x = e.x; p.z = e.z; } poeInimigo(st, 'esqueleto', p.x, p.z, e.sala, null, true); } return; }
  if (e.est === 'arma') { const g = e.g;
    if (g === 'corre') { e.x += sin(e.a) * 23 * dt; e.z += cos(e.a) * 23 * dt; if (!e.pego && d < e.r + 1.3) { e.pego = true; fereHeroi(st, e.d, ev, e); } if (colide(st.m, e, e.r)) { ev('pancada', e); return fim(1.7); } }
    if (e.t < e.dur) return;
    if (g === 'varre' || g === 'volta') { golpeia(st, e, 5.3, 1.25, e.d * .85, ev); ev('varrida', e, g); if (g === 'varre' && fase && st.rnd() < .7) return arma(e, .55, 'volta'); if (g === 'volta' && fase === 2 && st.rnd() < .5) return prep('esmaga', .8); return fim(.6); }
    if (g === 'esmaga') { golpeia(st, e, 6.6, .42, e.d * 1.25, ev); ev('pancada', e); if (fase) onda(); return fim(1.3); }
    if (g === 'agacha') { arma(e, .55, 'corre'); e.tr = true; e.pego = false; ev('corre', e); return; } if (g === 'crava') { onda(); if (e.n-- > 0) { e.t = e.dur - .6; e.tr = false; return; } return fim(1); } return fim(g === 'corre' ? 1.1 : .2); }
  if (e.cd > 0) { if (d > 3.8) segue(); else vira(4); return; } if (d > 13) return segue();
  const op = d < 6 ? ['varre', 'varre', 'esmaga', 'crava'] : ['agacha', 'agacha', 'crava', 'chega']; let g = op[st.rnd() * 4 | 0]; if (g === e.ult) g = op[st.rnd() * 4 | 0]; e.ult = g; if (g === 'chega') { e.cd = .8; return; } e.n = fase; prep(g, { varre: .85, esmaga: 1.1, agacha: .85, crava: 1 }[g]);
}
// ---------- um passo ----------
export function passo(st, inp, dt, ev = () => {}) {
  inp.mx ||= 0; inp.mz ||= 0; st.t += dt; const h = st.h; if (!h.morto) heroi(st, inp, dt, ev); if ((st.tc -= dt) <= 0) { st.tc = .25; st.campo = campo(st.m, h.x, h.z, 45); const s = salaDe(st.m, h.x, h.z); if (s && !st.vistas.has(s.i)) { st.vistas.add(s.i); ev('sala', s); } }
  for (const e of st.ini) if (e.hp > 0) inimigo(st, e, dt, ev);
  // corpos não se atravessam
  const V = st.ini.filter(e => e.hp > 0 && e.est !== 'dorme'); for (let i = 0; i < V.length; i++) { const a = V[i]; for (let j = i + 1; j < V.length; j++) { const b = V[j], dx = b.x - a.x, dz = b.z - a.z, d = hypot(dx, dz), f = a.r + b.r - d; if (f <= 0 || d < .001) continue; const p = b.r * b.r / (a.r * a.r + b.r * b.r), q = a.tipo === 'chefe' ? 0 : b.tipo === 'chefe' ? 1 : p; a.x -= dx / d * f * q; a.z -= dz / d * f * q; b.x += dx / d * f * (1 - q); b.z += dz / d * f * (1 - q); }
    if (!['esq', 'sal', 'contra'].includes(h.acao?.tipo)) { const dx = a.x - h.x, dz = a.z - h.z, d = hypot(dx, dz), f = a.r + .45 - d; if (f > 0 && d > .001) { const q = a.tipo === 'chefe' ? 0 : .7; a.x += dx / d * f * q; a.z += dz / d * f * q; h.x -= dx / d * f * (1 - q); h.z -= dz / d * f * (1 - q); } } colide(st.m, a, a.r); } colide(st.m, h, .5);
  // espremido para dentro de uma parede: volta ao último lugar livre
  for (const o of [h, ...V]) if (livre(st.m, o.x, o.z)) { o.bx = o.x; o.bz = o.z; } else if (o.bx !== undefined) { o.x = o.bx; o.z = o.bz; }
  for (const q of st.avisos) { q.t += dt; if (q.t < q.dur) continue; q.fora = true; area(st, q.x, q.z, q.r, e => fere(st, e, q.d, ev, { emp: 7, tonto: .4, post: 10, a: atan2(e.x - q.x, e.z - q.z) })); ev('estoura', q); } st.avisos = st.avisos.filter(q => !q.fora);
  for (const w of st.ondas) { w.r += w.v * dt; if (!w.pego && !(h.alt > .8) && abs(dist(w, h) - w.r) < .45) { w.pego = true; fereHeroi(st, w.d, ev, st.ini.find(e => e.id === w.de)); } } st.ondas = st.ondas.filter(w => w.r < w.max);
  for (const p of st.proj) { p.t += dt; p.x += sin(p.a) * p.v * dt; p.z += cos(p.a) * p.v * dt; if (p.t > p.vida || !livre(st.m, p.x, p.z)) { p.fora = true; continue; } if (p.meu) area(st, p.x, p.z, p.r, e => { if (!p.pegos.has(e.id)) { p.pegos.add(e.id); fere(st, e, p.d, ev, { emp: 4, a: p.a }); } }); else if (dist(p, h) < p.r + .45 && !(h.alt > .8)) { const pr = h.invul > 0; fereHeroi(st, p.d, ev, null); if (!pr) p.fora = true; } } st.proj = st.proj.filter(p => !p.fora);
  for (const i of st.itens) { i.t += dt; if (i.t < .45 || h.morto || dist(i, h) > 1.5) continue; if (i.poc) { if (h.poc >= 5) continue; h.poc++; } else { if (h.bolsa.length >= 20) { h.bolsa.sort((a, b) => b.poder - a.poder); h.bolsa.pop(); } h.bolsa.push(i.it); } i.fora = true; ev('pega', h, i); } st.itens = st.itens.filter(i => !i.fora);
  if (st.treino || st.ch && !st.ch.pegou) { const s = st.m.inicio; h.x = lim(h.x, s.x * T + .6, (s.x + s.w) * T - .6); h.z = lim(h.z, s.z * T + .6, (s.z + s.h) * T - .6); }
  if (!h.morto) for (const c of st.cand) { const d = dist(c, h); c.av = max(0, (c.av || 0) - dt); if (d > 3) c.dentro = false; else if (d < 1.7 && !c.dentro && !c.fechada) { if (st.ini.some(e => e.hp > 0 && e.est !== 'dorme' && dist(e, h) < 13)) { if (!c.av) { c.av = 3; ev('candPerigo', c); } continue; } const nova = !c.acesa; c.acesa = c.dentro = true; st.ponto = c.i; h.hp = h.A.vida; h.cura = 0; h.poc = max(h.poc, 3); if (st.ch) h.fur = nova ? 100 : max(h.fur, 60); ev('candeia', c, nova); } }
  if (st.ch) passoChama(st, dt, ev, { poeInimigo, solta: (o, it) => { const a = para(o, h), p = { x: o.x + sin(a) * 1.2, z: o.z + cos(a) * 1.2 }; colide(st.m, p, .5); st.itens.push({ id: ++st.nid, t: 0, x: p.x, z: p.z, it }); } });
  if (st.portal) { st.portal.t += dt; if (!h.morto && !st.portal.usado && st.portal.t > 2 && dist(st.portal, h) < 1.4) { st.portal.usado = true; ev('desce', h); } }
  if (st.ini.length > 90) st.ini = st.ini.filter(e => e.hp > 0);
}
export function equipa(h, i) { const n = h.bolsa[i]; if (!n) return; const v = h.eq[n.e]; h.bolsa.splice(i, 1); if (v) h.bolsa.splice(i, 0, v); h.eq[n.e] = n; recalcula(h); }
export const descarta = (h, i) => { h.bolsa.splice(i, 1); };
export function sorteiaMelhorias(st) { const h = st.h, L = Object.keys(MELHORIAS).filter(k => (h.mel[k] || 0) < MELHORIAS[k].max), o = []; while (o.length < 3 && L.length) o.push(L.splice(st.rnd() * L.length | 0, 1)[0]); return o; }
export function escolhe(h, k) { if (h.pontos < 1) return; h.pontos--; h.mel[k] = (h.mel[k] || 0) + 1; recalcula(h); if (k === 'folego') h.esq = min(h.A.esq, h.esq + 1); }
export function renasce(st) { const h = st.h; Object.assign(h, { ...noPonto(st), hp: h.A.vida, morto: false, acao: null, invul: 2, cura: 0, alt: 0, poc: max(h.poc, 2) }); if (st.ch) { h.fur = st.ch.pegou ? 100 : 6; st.ini = st.ini.filter(e => e.tipo !== 'sombra'); } st.proj = []; st.avisos = []; st.ondas = []; for (const e of st.ini) if (e.hp > 0) { e.est = 'dorme'; if (e.tipo === 'chefe') { e.hp = e.hpM; e.fase = 0; e.post = 0; e.queb = 0; } } }
export const guarda = h => ({ nivel: h.nivel, xp: h.xp, pontos: h.pontos, mel: h.mel, eq: h.eq, bolsa: h.bolsa, poc: h.poc, poder: h.poder, dicas: h.dicas });
