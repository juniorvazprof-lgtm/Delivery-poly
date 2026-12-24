// Teste da chama: a luz do herói é visão, força e poder ao mesmo tempo. Ela é guardada em h.fur (0 a 100).
import { livre, visao, salaDe, colide, T, N } from './mapa.js'; import { criaItem } from './itens.js';
const { min, max, hypot, sin, cos, PI, round } = Math;
export const CUSTO = 12, OFERTA = 30, ACENDER = 20, VOLTA = 35, raio = v => v < 33 ? 3.8 + v * .06 : v < 66 ? 7 + (v - 33) * .06 : 11.5 + (v - 66) * .11, faixa = v => v >= 66 ? 3 : v >= 33 ? 2 : v > 0 ? 1 : 0, FAIXAS = ['Apagada', 'Fraca', 'Firme', 'Viva'];
export const custoB = b => b.quente ? ACENDER / 2 : ACENDER;
export const forca = v => [.85, 1, 1, 1.25][faixa(v)];
export const naLuz = (st, o) => { const s = salaDe(st.m, o.x, o.z); return !!s && st.ch.acesas.has(s.i) || st.cand.some(c => c.acesa && hypot(c.x - o.x, c.z - o.z) < 5); };
export function preparaChama(st) {
  const { m, rnd } = st, usados = st.cand.map(c => c.x + ',' + c.z), canto = s => { const L = [[1, 1], [s.w - 2, 1], [1, s.h - 2], [s.w - 2, s.h - 2]].map(([u, v]) => [s.x + u, s.z + v]).filter(([a, b]) => m.chao[b * N + a] === 1).map(([a, b]) => ({ x: (a + .5) * T, z: (b + .5) * T, sala: s.i, corr: m.corr[(b) * N + a] })).filter(p => !usados.includes(p.x + ',' + p.z)).sort((a, b) => a.corr - b.corr || rnd() - .5); const p = L[0] || { x: s.cx, z: s.cz, sala: s.i }; usados.push(p.x + ',' + p.z); return p; };
  const meio = m.salas.filter(s => s !== m.inicio && s !== m.chefe).sort((a, b) => a.dist - b.dist);
  st.ch = { pegou: false, fase: 0, acesas: new Map(), ts: 4, tempo: [0, 0, 0, 0], arcasN: 0, ofertasN: 0, sombrasN: 0 }; const c = m.chefe; st.bras = [{ x: m.inicio.cx, z: m.inicio.cz, sala: m.inicio.i, origem: true, acesa: true, t: 0 }, ...meio.map(s => ({ x: s.cx, z: s.cz, sala: s.i, acesa: false, t: 0 })), ...[-4, 4].map(d => ({ x: c.cx + d * T, z: c.cz, sala: c.i, chefe: true, acesa: false, t: 0 }))]; st.cand[0].acesa = false; st.cand[0].fechada = true;
  const em = f => meio[min(meio.length - 1, f * meio.length | 0)]; st.arcas = [em(.3), em(.8)].map(s => ({ ...canto(s), aberta: false })); st.ofertas = [em(.5)].map(s => ({ ...canto(s), feita: false, t: 0 })); st.h.fur = 6;
}
const acendeSala = (st, i) => { if (!st.ch.acesas.has(i)) st.ch.acesas.set(i, st.t); };
export function passoChama(st, dt, ev, { poeInimigo, solta }) {
  const h = st.h, c = st.ch, luz = naLuz(st, h), antes = c.f ?? faixa(h.fur), chefe = st.ini.some(e => e.tipo === 'chefe' && e.hp > 0 && e.est !== 'dorme'); if (h.morto) return; if (!luz && !st.portal) h.fur = max(0, h.fur - dt * (!c.pegou ? 0 : chefe ? .25 : .75));
  const f = c.f = faixa(h.fur); c.tempo[f] += dt; if (f !== antes) ev('faixa', h, { f, antes }); const S = st.ini.filter(e => e.tipo === 'sombra' && e.hp > 0);
  if (c.pegou && f < 2 && !luz && !st.portal) { if ((c.ts -= dt) <= 0) { c.ts = f ? 8 : 4.5; if (S.length < (f ? 2 : 4)) for (let t = 0; t < 12; t++) { const a = h.a + PI + (st.rnd() - .5) * 3, p = { x: h.x + sin(a) * 6.5, z: h.z + cos(a) * 6.5 }; if (livre(st.m, p.x, p.z) && visao(st.m, h.x, h.z, p.x, p.z)) { const e = poeInimigo(st, 'sombra', p.x, p.z, -2, null, true); e.nasce = .8; c.sombrasN++; ev('sombra', e); break; } } } } else c.ts = max(c.ts, 3);
  for (const e of S) { e.some = f > 1 || luz ? (e.some || 0) + dt : 0; if (e.some > 1) { e.hp = 0; ev('some', e); } }
  // acender: chegar perto por um instante. Custa chama, mas ilumina a sala, queima a proteção de sombra e atordoa
  const vivos = i => st.ini.some(e => e.hp > 0 && e.sala === i);
  for (const b of st.bras) { const d = hypot(b.x - h.x, b.z - h.z); if (d > 2) { b.t = 0; b.av = false; } else if (b.origem && !c.pegou) { if ((b.t += dt) > .15) { c.pegou = true; h.fur = 100; st.cand[0].acesa = true; st.cand[0].fechada = false; st.cand[0].dentro = true; acendeSala(st, b.sala); ev('pegou', b); } }
    else if (!b.acesa) { const limpa = !b.chefe && !vivos(b.sala); if (!limpa && h.fur < custoB(b)) { if (!b.av) { b.av = true; ev('semChama', b); } } else if ((b.t += dt) > .22) { for (const q of st.bras) if (q.sala === b.sala) q.acesa = true; acendeSala(st, b.sala); if (limpa) { h.fur = min(100, h.fur + 15); b.pago = true; } else h.fur -= custoB(b); const L = st.ini.filter(e => e.hp > 0 && e.est !== 'dorme' && e.sala === b.sala && hypot(e.x - b.x, e.z - b.z) < 16); ev('braseiro', b, { limpa, custo: custoB(b), n: L.length }); for (const e of L) { if (e.tipo === 'chefe') { e.est = 'segue'; e.pausa = 1.4; e.post += 45; } else { e.tonto = 1.8; e.est = 'segue'; } } } }
    if (b.acesa && !b.pago && !b.origem && !b.chefe && !vivos(b.sala)) { b.pago = true; h.fur = min(100, h.fur + VOLTA); ev('devolve', b); } }
  // a cada fase o chefe apaga a sala dele
  const C = st.ini.find(e => e.tipo === 'chefe' && e.hp > 0); if (C && C.fase !== c.fase) { if (C.fase > c.fase && c.acesas.has(st.m.chefe.i)) { c.acesas.delete(st.m.chefe.i); for (const b of st.bras) if (b.chefe) { b.acesa = false; b.quente = true; b.t = 0; } ev('apagou', C); } c.fase = C.fase; }
  for (const e of st.ini) if (e.hp > 0) e.somb = c.pegou && e.tipo !== 'sombra' && !naLuz(st, e); if (st.portal) acendeSala(st, st.m.chefe.i);
  for (const a of st.arcas) if (!a.aberta && f < 2 && hypot(a.x - h.x, a.z - h.z) < 1.6) { a.aberta = true; c.arcasN++; solta(a, criaItem(st.rnd, st.prof * 2 + (h.nivel >> 1), { minRar: st.rnd() < .4 ? 3 : 2 })); ev('arca', a); }
  for (const o of st.ofertas) { if (o.feita) continue; if (!o.vista && hypot(o.x - h.x, o.z - h.z) < 6) { o.vista = true; ev('verOferta', o); } if (hypot(o.x - h.x, o.z - h.z) < 1.6 && h.fur > OFERTA) { o.t += dt; if (o.t > 1.4) { o.feita = true; h.fur -= OFERTA; h.pontos++; c.ofertasN++; ev('oferta', o); } } else o.t = max(0, o.t - dt * 2); }
}
export const heroiTeste = novo => ({ ...novo, nivel: 3, dicas: { treino: 1, esq: 1, pod: 1, poc: 1 }, mel: { vigor: 1, forca: 1 }, poder: 'giro', bolsa: [], eq: { arma: { e: 'arma', rar: 1, nv: 2, st: { crit: 4 }, base: 12, nome: 'Espada da Vigília', poder: 70 }, arm: { e: 'arm', rar: 0, nv: 2, st: { vida: 15 }, base: 16, nome: 'Cota da Vigília', poder: 47 }, anel: null } });
