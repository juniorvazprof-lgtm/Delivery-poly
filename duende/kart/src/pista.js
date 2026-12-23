// Pista "Volta da Vila": curva fechada, amostrada em N pontos. Frente = (sin d, cos d); lateral positiva = esquerda de quem corre.
const { sin, cos, hypot, atan2, floor, round, min, max, abs, PI } = Math;
export const MEIA = 5.4, MURO = 8.2, N = 600;
// [x, altura, z]. Reta da largada, curva, túnel de gelo, reta do looping, S, grampo e volta para casa.
const PTS = [[0, 0, -62], [0, 0, -40], [0, 0, -8], [0, 0, 28], [6, .6, 60], [26, 2, 84], [58, 3.4, 90], [90, 3.6, 80], [114, 1.6, 62], [128, 0, 38], [128, 0, 16], [128, 0, -12], [128, 0, -40], [128, 0, -62], [114, .6, -86], [90, 2, -92], [70, 3.4, -76], [66, 4, -50], [62, 3.4, -26], [47, 2.4, -13], [33, 1.6, -28], [31, 1, -54], [31, .4, -78], [26, 0, -93], [15.5, 0, -100], [5, 0, -93], [0, 0, -79]];
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export const giro = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; }; // ângulo entre -PI e PI
function monta() {
  const n = PTS.length, F = []; for (let i = 0; i < n; i++) for (let k = 0; k < 60; k++) F.push([0, 1, 2].map(j => cr(PTS[(i + n - 1) % n][j], PTS[i][j], PTS[(i + 1) % n][j], PTS[(i + 2) % n][j], k / 60)));
  const parte = F => { const ac = [0]; for (let i = 0; i < F.length; i++) { const a = F[i], b = F[(i + 1) % F.length]; ac.push(ac[i] + hypot(b[0] - a[0], b[2] - a[2])); } const L = ac.at(-1), R = []; let j = 0; for (let i = 0; i < N; i++) { const s = i / N * L; while (ac[j + 1] < s) j++; const u = (s - ac[j]) / (ac[j + 1] - ac[j]), a = F[j], b = F[(j + 1) % F.length]; R.push(a.map((v, k) => v + (b[k] - v) * u)); } return [R, L]; };
  let [G] = parte(F); for (let v = 0; v < 90; v++) G = G.map((p, i) => p.map((c, k) => c * .5 + (G[(i + N - 1) % N][k] + G[(i + 1) % N][k]) * .25)); // alisa: arredonda as curvas e não mexe nas retas
  const [Q, L] = parte(G), P = Q.map(([x, y, z]) => ({ x, y, z }));
  P.forEach((p, i) => { const a = P[(i + N - 1) % N], b = P[(i + 1) % N], h = hypot(b.x - a.x, b.z - a.z); p.tx = (b.x - a.x) / h; p.tz = (b.z - a.z) / h; p.d = atan2(p.tx, p.tz); });
  P.forEach((p, i) => { p.c = giro(P[(i + 4) % N].d - P[(i + N - 4) % N].d) / (8 * L / N); }); // curvatura: positiva vira à esquerda
  return { P, L, passo: L / N };
}
export const { P, L, passo } = monta();
export const volta = s => ((s % L) + L) % L;
export function ponto(s, lat = 0) { const u = volta(s) / passo, i = floor(u) % N, f = u - floor(u), a = P[i], b = P[(i + 1) % N], tx = a.tx + (b.tx - a.tx) * f, tz = a.tz + (b.tz - a.tz) * f, h = hypot(tx, tz); return { i, x: a.x + (b.x - a.x) * f + tz / h * lat, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f - tx / h * lat, d: atan2(tx, tz), c: a.c }; }
// ---------- trechos especiais ----------
const perto = (x, z) => { let m = 1e9, k = 0; P.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) { m = d; k = i; } }); return k * passo; }; // distância na pista de um lugar do mapa
export const TUNEL = { a: perto(44, 89), b: perto(118, 54) };
export const RAMPAS = [{ s: perto(0, 14), l: 7, h: 1.25 }, { s: perto(31, -44), l: 8, h: 1.7 }];
export const TURBOS = [{ s: perto(0, 14) - 10, lat: 0 }, { s: perto(127.6, 22), lat: -2.4 }, { s: perto(127.6, 22), lat: 2.4 }, { s: perto(100, -92), lat: 0 }, { s: perto(31, -44) - 9, lat: 0 }];
export const CAIXAS = [perto(4, 52), perto(127, -56), perto(65, -44), perto(1, -78)].flatMap(s => [-3.6, -1.2, 1.2, 3.6].map(lat => ({ s, lat })));
// Looping: para as regras é uma reta de comprimento D; no desenho, esses metros sobem, dão a volta e descem.
// O caminho de verdade é mais comprido que D, então lá dentro o avanço é dividido por fator e a velocidade na tela não muda.
export const LACO = (() => { const D = 36, r = 9.5, A = 7.6, s = perto(128, 5), n = 400, cru = u => { const t = 2 * PI * u; return [D * u + (r + D / (2 * PI)) * sin(t), r * (1 - cos(t)), -A * sin(t) * abs(sin(t))]; }, ac = [0]; for (let i = 0; i < n; i++) { const a = cru(i / n), b = cru((i + 1) / n); ac.push(ac[i] + hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); } const len = ac[n], de = q => { const v = min(1, max(0, q)) * len; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; ac[m] <= v ? a = m : b = m; } return (a + (v - ac[a]) / (ac[b] - ac[a])) / n; }; return { s, D, r, len, fator: len / D, cru, de }; })();
export const noLaco = s => { const q = volta(s - LACO.s); return q < LACO.D ? q / LACO.D : -1; };
export const fator = s => noLaco(s) >= 0 ? LACO.fator : 1;
export const noTunel = (s, f = 0) => volta(s - TUNEL.a + f) < TUNEL.b - TUNEL.a + 2 * f;
// Voo: na última volta, da marca a até a marca b, o kart vira foguete. alt é a altura sobre a pista e lim até onde dá para ir para os lados.
export const VOO = (() => { const a = 30, b = LACO.s - 12, sv = v => { v = min(1, max(0, v)); return v * v * (3 - 2 * v); }, env = s => sv((s - a) / 34) * sv((b - s) / 36); return { a, b, tem: s => s >= a && s < b, alt: s => env(s) * (12.8 + 1.5 * sin((s - a) * .055)), lim: s => 4.2 + 4.6 * env(s) }; })();
export const ARGOLAS = [0, 5, 1, -5, -1, 5.5, 0].map((lat, i) => ({ s: VOO.a + 44 + i * (VOO.b - VOO.a - 92) / 6, lat }));
// Lugar no mundo de um ponto da pista: posição e eixos frente (f), esquerda (l) e cima (u).
export function quadro3(s, lat = 0, h = 0) {
  const q = noLaco(s); if (q < 0) { const p = ponto(s, lat), f = [sin(p.d), 0, cos(p.d)]; return { p: [p.x, p.y + h, p.z], f, l: [f[2], 0, -f[0]], u: [0, 1, 0], d: p.d, laco: false }; }
  const o = ponto(LACO.s), F = [sin(o.d), 0, cos(o.d)], E = [F[2], 0, -F[0]], w = LACO.de(q), a = LACO.cru(w), e = 1e-3, b = LACO.cru(w - e), c = LACO.cru(w + e), mundo = v => [F[0] * v[0] + E[0] * v[2], v[1], F[2] * v[0] + E[2] * v[2]], un = v => { const m = hypot(...v); return v.map(x => x / m); };
  const f = un(mundo([c[0] - b[0], c[1] - b[1], c[2] - b[2]])), k = E[0] * f[0] + E[2] * f[2], l = un([E[0] - k * f[0], -k * f[1], E[2] - k * f[2]]), u = [f[1] * l[2] - f[2] * l[1], f[2] * l[0] - f[0] * l[2], f[0] * l[1] - f[1] * l[0]], m = mundo(a), z = lat * (1 - .28 * min(1, 10 * min(q, 1 - q)));
  const g = ponto(LACO.s + LACO.D), fim = [g.x - o.x - F[0] * LACO.D, g.y - o.y, g.z - o.z - F[2] * LACO.D], jq = q * q * (3 - 2 * q); // encosta a saída exatamente na pista
  return { p: [0, 1, 2].map(i => [o.x, o.y, o.z][i] + m[i] + fim[i] * jq + l[i] * z + u[i] * h), f, l, u, d: o.d, laco: true };
}
export function rampa(s) { for (const r of RAMPAS) { const q = volta(s - r.s); if (q < r.l) return r.h * q / r.l; } return 0; }
// Onde estou na pista? i é o último ponto conhecido: procura só ali perto (sem ele, procura em tudo).
export function acha(x, z, i = -1) {
  let m = 1e9, k = 0; const a = i < 0 ? 0 : -10, b = i < 0 ? N - 1 : 14; for (let j = a; j <= b; j++) { const q = (max(i, 0) + j + N) % N, d = (P[q].x - x) ** 2 + (P[q].z - z) ** 2; if (d < m) { m = d; k = q; } }
  const p = P[k], ao = (x - p.x) * p.tx + (z - p.z) * p.tz, lat = (x - p.x) * p.tz - (z - p.z) * p.tx, s = volta(k * passo + ao), g = ponto(s); return { i: k, s, lat, y: g.y + rampa(s), d: g.d, c: p.c, dist: Math.sqrt(m) };
}
