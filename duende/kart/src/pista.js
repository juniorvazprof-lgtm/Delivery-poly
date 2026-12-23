// Pista "Volta da Vila": curva fechada, amostrada em N pontos. Frente = (sin d, cos d); lateral positiva = esquerda de quem corre.
const { sin, cos, hypot, atan2, floor, round, min, max, abs, PI } = Math;
export const MEIA = 5.4, MURO = 8.2, N = 480;
const E = 1.36, PTS = [[0, 0, -34], [0, 0, -4], [0, 0, 28], [8, 1, 49], [28, 3, 58], [46, 4.6, 46], [48, 4.6, 24], [62, 3, 8], [84, 2, 6], [99, 1, -10], [93, 0, -33], [71, 0, -41], [52, 1.2, -28], [34, 2.2, -31], [28, 1.2, -53], [12, 0, -63], [1, 0, -52]].map(p => p.map((v, i) => v * (i === 1 ? 1 : E)));
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export const giro = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; }; // ângulo entre -PI e PI
function monta() {
  const n = PTS.length, F = []; for (let i = 0; i < n; i++) for (let k = 0; k < 60; k++) F.push([0, 1, 2].map(j => cr(PTS[(i + n - 1) % n][j], PTS[i][j], PTS[(i + 1) % n][j], PTS[(i + 2) % n][j], k / 60)));
  const ac = [0]; for (let i = 0; i < F.length; i++) { const a = F[i], b = F[(i + 1) % F.length]; ac.push(ac[i] + hypot(b[0] - a[0], b[2] - a[2])); }
  const L = ac.at(-1), P = []; let j = 0; for (let i = 0; i < N; i++) { const s = i / N * L; while (ac[j + 1] < s) j++; const u = (s - ac[j]) / (ac[j + 1] - ac[j]), a = F[j], b = F[(j + 1) % F.length]; P.push({ x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, z: a[2] + (b[2] - a[2]) * u }); }
  P.forEach((p, i) => { const a = P[(i + N - 1) % N], b = P[(i + 1) % N], h = hypot(b.x - a.x, b.z - a.z); p.tx = (b.x - a.x) / h; p.tz = (b.z - a.z) / h; p.d = atan2(p.tx, p.tz); });
  P.forEach((p, i) => { p.c = giro(P[(i + 4) % N].d - P[(i + N - 4) % N].d) / (8 * L / N); }); // curvatura: positiva vira à esquerda
  return { P, L, passo: L / N };
}
export const { P, L, passo } = monta();
export const LARGADA = 0; // a linha fica no ponto 0
export const RAMPAS = [{ s: L * .125, l: 7, h: 1.25 }, { s: L * .56, l: 6, h: 1 }];
export const TURBOS = [{ s: L * .125 - 9, lat: 0 }, { s: L * .4, lat: -2.6 }, { s: L * .72, lat: 2.4 }];
export const CAIXAS = [.2, .47, .8].flatMap(f => [-3.6, -1.2, 1.2, 3.6].map(lat => ({ s: L * f, lat })));
export const volta = s => ((s % L) + L) % L;
export function ponto(s, lat = 0) { const u = volta(s) / passo, i = floor(u) % N, f = u - floor(u), a = P[i], b = P[(i + 1) % N], tx = a.tx + (b.tx - a.tx) * f, tz = a.tz + (b.tz - a.tz) * f, h = hypot(tx, tz); return { i, x: a.x + (b.x - a.x) * f + tz / h * lat, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f - tx / h * lat, d: atan2(tx, tz), c: a.c }; }
export function rampa(s) { for (const r of RAMPAS) { const q = volta(s - r.s); if (q < r.l) return r.h * q / r.l; } return 0; }
// Onde estou na pista? i é o último ponto conhecido: procura só ali perto (sem ele, procura em tudo).
export function acha(x, z, i = -1) {
  let m = 1e9, k = 0; const a = i < 0 ? 0 : -10, b = i < 0 ? N - 1 : 14; for (let j = a; j <= b; j++) { const q = (max(i, 0) + j + N) % N, d = (P[q].x - x) ** 2 + (P[q].z - z) ** 2; if (d < m) { m = d; k = q; } }
  const p = P[k], ao = (x - p.x) * p.tx + (z - p.z) * p.tz, lat = (x - p.x) * p.tz - (z - p.z) * p.tx, s = volta(k * passo + ao), g = ponto(s); return { i: k, s, lat, y: g.y + rampa(s), d: g.d, c: p.c, dist: Math.sqrt(m) };
}
