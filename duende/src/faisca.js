// Faísca, protagonista. O modelo vem de blender/faisca/Faisca-v2.blend; aqui ficam hierarquia, luzes e expressões.
import * as T from 'three'; import { pecas, MAT } from './modelos.js';
const { sin, PI, max } = Math;
export const NOME = 'Faísca';
const PAI = { ante_d: 'braco_d', ante_e: 'braco_e', canela_d: 'perna_d', canela_e: 'perna_e', ponta: 'cabeca', bengala: 'ante_d' }, ROSTO = ['olho_d', 'olho_e', 'brilho_d', 'brilho_e', 'sobr_d', 'sobr_e', 'sorriso', 'aberta', 'redonda', 'feliz'];
const LUZ = { luz_r: 0, luz_g: 1, luz_b: 2 }, lampada = [0, 1, 2].map(() => new T.MeshBasicMaterial({ vertexColors: true }));
export function criaFaisca() {
  const r = new T.Group(), P = r.partes = {}, pos = {};
  for (const p of pecas('faisca')) {
    const n = P[p.n] = new T.Group(); pos[p.n] = p.t;
    for (const { b, g } of p.m) { const m = new T.Mesh(g, p.n in LUZ ? lampada[LUZ[p.n]] : b === 2 ? MAT.polido : MAT.heroi); m.castShadow = !(p.n in LUZ) && !ROSTO.includes(p.n); m.receiveShadow = m.castShadow; n.add(m); }
  }
  for (const k in P) { const pai = PAI[k] || (ROSTO.includes(k) ? 'cabeca' : null), a = pos[k], b = pai ? pos[pai] : [0, 0, 0]; P[k].position.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); (pai ? P[pai] : r).add(P[k]); }
  P.bengala.position.set(.0, -.2, .05); r.ponta = P.ponta; for (const k of ROSTO) P[k].userData.y = P[k].position.y, P[k].userData.x = P[k].position.x;
  return r;
}
// humor: [abertura dos olhos, altura e giro da sobrancelha, boca]
const HUMOR = { calmo: [1, 0, 0, 'sorriso'], bravo: [.86, -.016, .34, 'sorriso'], dor: [.22, -.012, -.3, 'redonda'], medo: [1.16, .022, -.28, 'redonda'], feliz: [1, .02, -.1, 'aberta'] };
const OLHOS = [['olho_d', 'brilho_d', 'sobr_d', -1], ['olho_e', 'brilho_e', 'sobr_e', 1]], BOCAS = ['sorriso', 'aberta', 'redonda'];
export function rosto(h, dt, t, humor = 'calmo', mx = 0, my = 0) {
  const a = h.rosto ??= { ab: 1, s: 0, r: 0, x: 0, y: 0, prox: 1.5, pisca: 9 }, H = HUMOR[humor], k = 1 - Math.exp(-dt * 18), P = h.partes, feliz = humor === 'feliz';
  a.ab += (H[0] - a.ab) * k; a.s += (H[1] - a.s) * k; a.r += (H[2] - a.r) * k; a.x += (mx - a.x) * k * .7; a.y += (my - a.y) * k * .7; a.pisca += dt; if ((a.prox -= dt) < 0) { a.pisca = 0; a.prox = Math.random() < .2 ? .22 : 1.6 + Math.random() * 3; }
  const p = a.pisca < .16 ? sin(a.pisca / .16 * PI) : 0, ab = max(.07, a.ab * (1 - p * .95));
  for (const [no, nb, ns, s] of OLHOS) {
    const o = P[no], b = P[nb], so = P[ns]; o.visible = b.visible = !feliz; b.visible &&= ab > .4;
    o.scale.y = ab; o.position.x = o.userData.x + a.x * .012; o.position.y = o.userData.y + a.y * .012; b.position.x = b.userData.x + a.x * .02; b.position.y = b.userData.y + a.y * .02;
    so.position.y = so.userData.y + a.s - p * .006; so.rotation.z = s * a.r;
  }
  P.feliz.visible = feliz; for (const b of BOCAS) P[b].visible = b === H[3];
}
export function luzinhas(t) { lampada.forEach((m, i) => m.color.setScalar(.75 + 1.9 * max(0, sin(t * 3.2 - i * 2.1)))); }
