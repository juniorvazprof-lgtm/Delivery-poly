// Regras da corrida: sem desenho nem som, para poder ser testada e para rodar igual em todos os aparelhos.
import { L, MEIA, MURO, TURBOS, CAIXAS, acha, ponto, giro, volta, noLaco, fator, VOO, ARGOLAS } from './pista.js';
const { sin, cos, hypot, atan2, min, max, abs, exp, sign, PI } = Math, lim = (v, a, b) => max(a, min(b, v));
export const PILOTOS = [
  { id: 'faisca', nome: 'Faísca', carro: 'Turbolâmpada', frase: 'Equilibrado em tudo', cor: '#2f9e4f', v: 27, a: 18, c: 2, m: 1, bar: [3, 3, 3] },
  { id: 'general', nome: 'General', carro: 'Bate-Queixo', frase: 'Faz curva como ninguém', cor: '#2f6bd8', v: 26.4, a: 18, c: 2.25, m: 1.1, bar: [2, 3, 5] },
  { id: 'golem', nome: 'Golem', carro: 'Campanário', frase: 'Pesado e veloz', cor: '#f2b62c', v: 27.7, a: 14, c: 1.85, m: 1.7, bar: [5, 1, 2] },
  { id: 'krampus', nome: 'Krampus', carro: 'Fornalha', frase: 'Arranca na frente', cor: '#d8263a', v: 26.3, a: 24, c: 2, m: 1.2, bar: [2, 5, 3] },
];
export const ITENS = ['chocolate', 'neve', 'gelo', 'rojao', 'sino'];
const CHANCE = [[1, 3, 5, 0, 3], [3, 4, 3, 2, 2], [4, 3, 2, 4, 1], [6, 2, 0, 6, 1]]; // por colocação
export const CARGAS = [.65, 1.4, 2.4]; // segundos de derrapagem para cada nível de turbo
export const ESPERA = 4, VOLTAS = 3, NIVEIS = [{ v: .92, r: .1 }, { v: 1.03, r: .3 }, { v: 1.1, r: .5 }];
export function novaCorrida({ grid, voltas = VOLTAS, nivel = 1, rnd = Math.random }) {
  return { t: -ESPERA, voltas, nivel, rnd, tiros: [], gelos: [], vistos: {}, nid: 0, caixas: CAIXAS.map(c => ({ ...ponto(c.s, c.lat), volta: 0 })),
    karts: grid.map((g, n) => { const p = ponto(-5 - n * 3.4, n % 2 ? -2.2 : 2.2), q = acha(p.x, p.z); return { n, pi: g.pi, tipo: g.tipo, dono: g.dono ?? null, x: p.x, y: q.y, z: p.z, vy: 0, dir: p.d, mdir: p.d, v: 0, i: q.i, s: q.s, lat: q.lat, prog: q.s - L, ar: false, slip: 0, preso: 0, lado: 0, folga: 0, segura: false, alto: false, truque: 0, laco: false, voo: false, vl: 0, argolas: 0, roda: 0, turbo: 0, escudo: 0, imune: 0, der: 0, carga: 0, item: null, sorteio: 0, fim: 0, e: 0, ia: { lat: (n - 1.5) * 1.6, t: 0, usa: 0, der: 0 }, pos: n + 1 }; }) };
}
export const ordem = st => [...st.karts].sort((a, b) => a.fim && b.fim ? a.fim - b.fim : a.fim ? -1 : b.fim ? 1 : b.prog - a.prog);
const ficha = k => PILOTOS[k.pi];
function gira(st, k, ev) { if (k.imune > 0 || k.roda > 0 || k.fim) return false; if (k.escudo > 0) { k.escudo = 0; k.imune = 1; ev('defende', k); return true; } k.roda = 1.15; k.imune = 2.8; k.turbo = 0; k.der = 0; k.carga = 0; k.v *= .45; k.slip = 0; ev('gira', k); return true; }
// Põe no mundo o que um piloto usou. Vem daqui mesmo ou de outro aparelho, com os mesmos dados.
export function aplica(st, u) {
  if (st.vistos[u.id]) return false; st.vistos[u.id] = 1;
  if (u.tipo === 'neve' || u.tipo === 'rojao') st.tiros.push({ id: u.id, tipo: u.tipo, n: u.n, alvo: u.alvo, x: u.x, z: u.z, y: u.y, dir: u.dir, ...(q => ({ i: q.i, s: q.s, lat: q.lat, voo: u.y - q.y > 3 }))(acha(u.x, u.z)), t: 0 });
  if (u.tipo === 'gelo') st.gelos.push({ id: u.id, n: u.n, x: u.x, z: u.z, t: 0, ...(({ s, lat, y }) => ({ s, lat, y }))(acha(u.x, u.z)) }); // solta do foguete, a poça cai na pista
  return true;
}
function usa(st, k, ev) {
  const tipo = k.item; if (!tipo || k.sorteio > 0 || k.roda > 0) return; k.item = null;
  if (tipo === 'chocolate') k.turbo = max(k.turbo, 1.7); else if (tipo === 'sino') k.escudo = 7;
  const f = tipo === 'gelo' ? -2.2 : 1.9, o = ordem(st), a = o[o.indexOf(k) - 1], u = { id: `${k.n}-${k.dono ?? ''}-${++st.nid}`, tipo, n: k.n, alvo: a && !a.fim ? a.n : -1, x: k.x + sin(k.mdir) * f, z: k.z + cos(k.mdir) * f, y: k.y, dir: k.mdir };
  aplica(st, u); ev('usa', k, u);
}
function pensa(st, k, dt) { // IA: mira um ponto adiante, escolhe a faixa e guarda o item para a hora certa
  const A = k.ia, N = NIVEIS[st.nivel], f = 5 + k.v * .42; if ((A.t -= dt) < 0) { A.t = .7 + st.rnd() * 1.6; A.lat = (st.rnd() - .5) * 6.4; if (!k.item) { const c = CAIXAS.find(c => { const q = volta(c.s - k.s); return q > 6 && q < 40; }); if (c) A.lat = [-3.6, -1.2, 1.2, 3.6][st.rnd() * 4 | 0]; } }
  const p0 = ponto(k.s + f); let lat = lim(A.lat + lim(p0.c * 60, -2.4, 2.4), -4.2, 4.2);
  for (const g of st.gelos) { const q = acha(g.x, g.z, k.i), d = volta(q.s - k.s); if (d < 15 && abs(q.lat - lat) < 1.8 && q.dist < 12) lat = q.lat > 0 ? q.lat - 2.8 : q.lat + 2.8; }
  const p = ponto(k.s + f, lat), er = giro(atan2(p.x - k.x, p.z - k.z) - k.mdir), c = abs(ponto(k.s + 7).c); let e = lim(-er * 2.6, -1, 1);
  if (!A.der && c > .042 && k.v > 17 && st.rnd() < N.r * dt * 9) A.der = 1; if (A.der && (c < .022 || abs(er) > .8)) A.der = 0;
  let usar = false; if (k.item && k.sorteio <= 0) { A.usa += dt; const o = ordem(st), j = o.indexOf(k), fr = o[j - 1], at = o[j + 1], perto = q => q && abs(q.prog - k.prog); usar = A.usa > 7 || A.usa > .8 && (k.item === 'chocolate' ? c < .012 : k.item === 'neve' ? fr && perto(fr) < 20 && abs(giro(atan2(fr.x - k.x, fr.z - k.z) - k.mdir)) < .16 : k.item === 'gelo' ? at && perto(at) < 14 : k.item === 'rojao' ? !!fr && A.usa > 1.6 : A.usa > 2); } else A.usa = 0;
  return { e, der: !!A.der, item: usar, freio: abs(er) > 1.1 && k.v > 13 };
}
// quanto a IA corre: o nível escolhido e um elástico que a mantém perto das pessoas
function ritmo(st, k) { if (k.tipo !== 'ia' && !k.fim) return 1; const h = st.karts.filter(q => q.tipo !== 'ia' && !q.fim); let v = NIVEIS[st.nivel].v; if (h.length) v *= 1 + lim((max(...h.map(q => q.prog)) - k.prog) / 60, -1, 1) * .1; return k.fim ? v * .7 : v; }
// Foguete: sem chão, sem derrapagem. As setas deslizam de lado com inércia; a altura é automática; as argolas dão impulso.
function voa(st, k, inp, dt, ev) {
  const F = ficha(k), A = k.ia; let e = lim(inp.e || 0, -1, 1);
  if (k.tipo === 'ia') { const j = ARGOLAS.findIndex(a => a.s > k.s); if (A.arg !== j) { A.arg = j; A.quer = st.rnd() < [.3, .5, .7][st.nivel] ? ARGOLAS[j]?.lat ?? 0 : (st.rnd() - .5) * 9; } e = lim((k.lat + k.vl * .22 - A.quer) * .7, -1, 1); }
  k.e += lim(e - k.e, -9 * dt, 9 * dt); const vm = F.v * 1.12 * ritmo(st, k) * (k.turbo > 0 ? 1.34 : 1) * (k.roda ? .4 : 1); k.v = k.v < vm ? min(vm, k.v + (k.turbo > 0 ? 34 : 15) * dt) : max(vm, k.v - 12 * dt);
  k.vl += (-k.e * 14.5 - k.vl) * (1 - exp(-dt * 4.6)); const M = VOO.lim(k.s); k.lat += k.vl * dt; if (abs(k.lat) > M) { k.lat += (sign(k.lat) * M - k.lat) * (1 - exp(-dt * 14)); if (k.vl * k.lat > 0) k.vl *= 1 - 8 * dt; }
  const s0 = k.s, ds = k.v * dt; for (const a of ARGOLAS) if (a.s > s0 && a.s <= s0 + ds && abs(k.lat - a.lat) < 2.5) { k.turbo = max(k.turbo, .95); k.argolas++; ev('argola', k, a); }
  k.prog += ds; const p = ponto(s0 + ds, k.lat), y = p.y + VOO.alt(s0 + ds); k.s = volta(s0 + ds); k.i = p.i; k.x = p.x; k.z = p.z; k.vy = (y - k.y) / dt; k.y = y; k.mdir = k.dir = giro(p.d + atan2(k.vl, max(8, k.v)));
  if (inp.item) usa(st, k, ev); if (!VOO.tem(k.s)) { k.voo = false; k.vy = 0; k.vl = 0; k.turbo = max(k.turbo, .9); k.mdir = k.dir = p.d; ev('vira', k, false); }
}
function anda(st, k, inp, dt, ev) {
  const F = ficha(k), ia = k.tipo === 'ia' || k.fim, livre = st.t >= 0; for (const c of ['turbo', 'escudo', 'imune']) k[c] = max(0, k[c] - dt);
  if (k.sorteio > 0 && (k.sorteio -= dt) <= 0) { k.sorteio = 0; ev('item', k); }
  if (!livre) { k.e = inp.e || 0; return; }
  if (k.roda > 0) { k.roda = max(0, k.roda - dt); inp = { e: 0 }; }
  if (!k.voo && !k.fim && VOO.tem(k.s) && Math.floor(k.prog / L) === st.voltas - 1) { k.voo = true; k.ar = k.alto = false; k.truque = k.der = k.carga = k.slip = k.vl = 0; ev('vira', k, true); }
  if (k.voo) return voa(st, k, inp, dt, ev);
  // Direção arcade: mdir é o rumo do kart e obedece na hora; dir é para onde o nariz aponta (só o jeito de andar de lado).
  // Toque curto corrige pouco, segurar fecha a curva; soltar ou inverter responde mais depressa.
  const q0 = lim(inp.e || 0, -1, 1), volta0 = abs(q0) < .05 || q0 * k.e < 0; k.e += lim(q0 - k.e, -(volta0 ? 11 : 6.5) * dt, (volta0 ? 11 : 6.5) * dt); const e = k.e, ve = k.v / F.v;
  // sem botão (auto): segurar a direção derrapa; uma soltada curta mantém a carga, soltar de vez ou inverter solta o turbo
  if (inp.auto) { const l = abs(q0) > .6 ? sign(q0) : 0; k.preso = l && l === k.lado ? k.preso + dt : 0; k.lado = l; if (l && l === k.der) k.folga = .2; else k.folga -= dt; inp.der = k.der ? l !== -k.der && k.folga > 0 : k.alto ? abs(q0) > .3 : k.preso > .2 && k.v > 14; if (k.alto && !k.truque) k.segura = false; }
  // derrapagem: o botão dá um pulinho; virando (até no ar) ele trava o lado. Quanto mais fecha, mais rápido carrega
  if (inp.der && !k.segura && !k.roda) { if (k.ar && k.alto) { if (!k.truque) { k.truque = 1; ev('truque', k); } } else if (!k.ar && !k.der && k.v > 10) { k.vy = inp.auto ? 1.9 : 3; k.ar = true; k.alto = false; ev('pulinho', k); } } k.segura = !!inp.der;
  if (inp.der && !k.der && !k.alto && abs(q0) > .2 && k.v > 10 && !k.roda) { k.der = sign(q0); k.carga = 0; k.folga = .2; }
  if (k.der && (!inp.der || k.v < 9)) { const n = CARGAS.filter(c => k.carga >= c).length; if (n) { k.turbo = max(k.turbo, [.6, 1.1, 1.8][n - 1]); k.v = max(k.v, F.v * 1.12); ev('mini', k, n); } k.mdir = giro(k.mdir - k.slip * .3); k.slip *= .7; k.der = 0; k.carga = 0; }
  if (k.der && !k.ar) { const c0 = k.carga; k.carga += dt * (.8 + .55 * max(0, e * k.der)) * (inp.auto ? 1.5 : 1); CARGAS.forEach((c, n) => { if (c0 < c && k.carga >= c) ev('faisca', k, n + 1); }); }
  // o kart acompanha a curva quase sozinho e o jogador escolhe a faixa; o rumo nunca abre demais em relação à pista
  const est = ponto(k.s), laco = noLaco(k.s) >= 0, w = k.der ? k.der * F.c * (inp.auto ? .4 + .6 * max(0, e * k.der) : .8 + .4 * e * k.der) : e * F.c * .85 * min(1, ve * 2.2);
  k.mdir = giro(k.mdir - w * dt * (k.ar && k.alto ? .45 : 1) + est.c * k.v * dt * (laco ? 0 : .85));
  { const a = giro(ponto(k.s + (laco ? 0 : k.v * .06)).d - sign(k.lat) * lim(abs(k.lat) - MEIA + .3, 0, 1) * .16 - k.mdir), fora = -a * k.lat > 0, borda = fora ? lim((abs(k.lat) - MEIA + 3.4) / 3, 0, 1) : 0, teto = (k.der ? .62 : .5) * (1 - borda) + .02;
    if (abs(q0) < .08 && !k.der) k.mdir = giro(k.mdir + a * (1 - exp(-dt * 4))); if (abs(a) > teto) k.mdir = giro(k.mdir + (a - sign(a) * teto) * (1 - exp(-dt * 30))); }
  k.slip += ((k.der ? k.der * (.44 + .16 * e * k.der) : e * .13) - k.slip) * (1 - exp(-dt * (k.der ? 9 : 12))); k.dir = giro(k.mdir - k.slip);
  // velocidade
  const fora = !k.ar && abs(k.lat) > MEIA + .3; let vm = F.v * ritmo(st, k);
  if (k.turbo > 0) vm *= 1.38; else if (fora) vm *= .55; if (inp.freio) vm = 0; if (k.roda) vm *= .3; if (laco) { vm = max(vm, F.v); k.v = max(k.v, 19); } if (!k.der && !k.ar) vm *= 1 - .07 * e * e;
  if (k.v < vm) k.v = min(vm, k.v + F.a * (k.turbo > 0 ? 2.8 : 1) * (1 - .72 * min(1, k.v / F.v)) * dt + (k.turbo > 0 ? 12 * dt : 0)); else k.v = max(vm, k.v - (inp.freio ? 26 : fora ? 24 : 11) * dt);
  const fz = laco ? fator(k.s) : 1; k.x += sin(k.mdir) * k.v * dt / fz; k.z += cos(k.mdir) * k.v * dt / fz; if (laco !== k.laco) { k.laco = laco; ev(laco ? 'entraLaco' : 'saiLaco', k); }
  // chão, muro e progresso
  const q = acha(k.x, k.z, k.i); if (abs(q.lat) > MURO) { const p = ponto(q.s, sign(q.lat) * MURO); k.x = p.x; k.z = p.z; const a = giro(k.mdir - q.d); q.lat = sign(q.lat) * MURO; if (sin(a) * q.lat > 0) { if (abs(sin(a)) > .3 && k.v > 8) ev('muro', k); k.v *= 1 - min(.4, abs(sin(a)) ** 2 * .6); k.mdir = giro(q.d + (cos(a) < 0 ? PI + a * .1 : -a * .25)); if (abs(sin(a)) > .5) { k.der = 0; k.carga = 0; } } }
  let ds = q.s - k.s; if (ds > L / 2) ds -= L; if (ds < -L / 2) ds += L; const va = Math.floor(k.prog / L); k.prog += ds; k.s = q.s; k.i = q.i; k.lat = q.lat;
  const vo = Math.floor(k.prog / L); if (vo > va && vo > (k.vmax ?? 0)) { k.vmax = vo; if (vo >= st.voltas && !k.fim) { k.fim = st.t; k.item = null; k.der = 0; ev('fim', k); } else if (!k.fim) ev('volta', k, vo); }
  if (k.ar) { k.vy -= 24 * dt; k.y += k.vy * dt; if (k.y <= q.y) { if (k.alto) { ev('pousa', k); if (k.truque) { k.turbo = max(k.turbo, 1); ev('mini', k, 1); } } k.alto = false; k.truque = 0; k.y = q.y; k.ar = false; k.vy = 0; } }
  else { const y0 = k.y; const vy = (q.y - y0) / dt; if (q.y < y0 + k.vy * dt - .06 - 24 * dt * dt) { k.ar = true; k.y += k.vy * dt; if (k.vy > 2.5) { k.alto = true; ev('salto', k); } } else { k.y = q.y; k.vy = lim(vy, -8, 6); } }
  if (!k.ar) for (const T of TURBOS) { const d = volta(k.s - T.s + 1.6); if (d < 3.2 && abs(k.lat - T.lat) < 2.3) { if (k.turbo < .5) ev('placa', k); k.turbo = max(k.turbo, .9); } }
  for (const c of st.caixas) if (st.t >= c.volta && hypot(c.x - k.x, c.z - k.z) < 1.55 && k.y - c.y < 2.4) { c.volta = st.t + 4; ev('caixa', k, c); if (!k.item && !k.fim) { const C = CHANCE[min(3, k.pos - 1)]; let r = st.rnd() * C.reduce((a, b) => a + b); k.item = ITENS[C.findIndex(v => (r -= v) < 0)] ?? 'neve'; k.sorteio = 1.1; } }
  if (inp.item && !k.fim) usa(st, k, ev);
}
export function passo(st, inps, dt, ev = () => {}) {
  const t0 = st.t; st.t += dt; for (const m of [-3, -2, -1, 0]) if (t0 < m && st.t >= m) ev('conta', null, -m);
  for (const k of st.karts) if (k.tipo !== 'remoto') anda(st, k, k.tipo === 'ia' || k.fim ? pensa(st, k, dt) : inps[k.n] || {}, dt, ev);
  // encontrões: o mais leve cede mais; kart de outro aparelho só é movido por lá
  for (let a = 0; a < st.karts.length; a++) for (let b = a + 1; b < st.karts.length; b++) {
    const A = st.karts[a], B = st.karts[b], dx = B.x - A.x, dz = B.z - A.z, d = hypot(dx, dz); if (d > (noLaco(A.s) >= 0 ? 1.1 : 1.9) || d < .001 || abs(A.y - B.y) > 1.3) continue; if (A.voo || B.voo) { const l = sign(A.lat - B.lat) || 1; if (A.voo) A.vl += l * 40 * dt; if (B.voo) B.vl -= l * 40 * dt; continue; } const f = 1.9 - d, ma = A.tipo === 'remoto' ? 1e6 : ficha(A).m * (A.escudo ? 3 : 1), mb = B.tipo === 'remoto' ? 1e6 : ficha(B).m * (B.escudo ? 3 : 1), nx = dx / d, nz = dz / d;
    if (A.tipo !== 'remoto') { A.x -= nx * f * mb / (ma + mb); A.z -= nz * f * mb / (ma + mb); } if (B.tipo !== 'remoto') { B.x += nx * f * ma / (ma + mb); B.z += nz * f * ma / (ma + mb); }
    const fr = (sin(A.mdir) * A.v - sin(B.mdir) * B.v) * nx + (cos(A.mdir) * A.v - cos(B.mdir) * B.v) * nz; if (fr > 3) { ev('encontro', A); if (A.tipo !== 'remoto') A.v = max(4, A.v - fr * .35 * mb / (ma + mb)); if (B.tipo !== 'remoto') B.v = min(30, B.v + fr * .25 * ma / (ma + mb)); }
  }
  for (const o of st.tiros) {
    o.t += dt; const vel = o.tipo === 'neve' ? 40 : 34, al = st.karts[o.alvo], fz = fator(o.s ?? -1);
    if (o.tipo === 'rojao') { const q = acha(o.x, o.z, o.i), pt = al && !al.fim && hypot(al.x - o.x, al.z - o.z) < 11 ? al : ponto(q.s + 7); o.dir = giro(o.dir + lim(giro(atan2(pt.x - o.x, pt.z - o.z) - o.dir), -6 * dt, 6 * dt)); }
    o.x += sin(o.dir) * vel * dt / fz; o.z += cos(o.dir) * vel * dt / fz; const q = acha(o.x, o.z, o.i); o.i = q.i; o.s = q.s; o.lat = q.lat; if (!VOO.tem(q.s)) o.voo = false; o.y = q.y + (o.voo ? VOO.alt(q.s) : 0); if (abs(q.lat) > MURO + .3 || o.t > (o.tipo === 'neve' ? 2.6 : 8)) { o.fora = 1; ev('estoura', null, o); continue; }
    for (const k of st.karts) if (!(k.n === o.n && (o.tipo === 'rojao' || o.t < .5)) && hypot(k.x - o.x, k.z - o.z) < 1.5 && abs(k.y - o.y) < 1.6) { o.fora = 1; ev('estoura', null, o); if (k.tipo !== 'remoto') gira(st, k, ev); break; }
  }
  for (const g of st.gelos) { g.t += dt; if (g.t > 28) g.fora = 1; for (const k of st.karts) if (!g.fora && !(k.n === g.n && g.t < .8) && !k.ar && !k.voo && hypot(k.x - g.x, k.z - g.z) < 1.45) { g.fora = 1; ev('estoura', null, g); if (k.tipo !== 'remoto') gira(st, k, ev); } }
  st.tiros = st.tiros.filter(o => !o.fora); st.gelos = st.gelos.filter(o => !o.fora); ordem(st).forEach((k, i) => { if (k.pos !== i + 1) { k.pos = i + 1; if (st.t > 2) ev('pos', k); } });
}
// Tempo de chegada de cada um; quem ainda corre recebe uma estimativa pelo que falta.
export const resultado = st => ordem(st).map(k => ({ n: k.n, pi: k.pi, t: k.fim || st.t + max(0, st.voltas * L - k.prog) / 24, certo: !!k.fim }));
