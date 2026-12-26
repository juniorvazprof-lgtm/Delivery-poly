// Terreno, rio, estradas, vila, ceu e colisao com o cenario. Unidade: metro. Norte = -z.
import * as T from '../vendor/three.js';
import { nivel } from './config.js';
import { G, FOGV, DENS, DIA, ESCURO, calor } from './noite.js';
export const TAM = 2304, N = 256, CEL = TAM / N, MEIO = TAM / 2, AGUA = .6;
export const BASE = { x: 40, z: 640 }, VILA = { x: 60, z: -70 };
const az = (.6067 - .5) * Math.PI * 2, el = .36; export const SOL = new T.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
export const NEBLINA = DIA; export { FOGV };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, suave = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
export { clamp, lerp, suave };
export function sorteio(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
export function ruido(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(h2(i, j), h2(i + 1, j), a), lerp(h2(i, j + 1), h2(i + 1, j + 1), a), b) * 2 - 1; }
const fbm = (x, y) => ruido(x, y) * .55 + ruido(x * 2.1 + 9, y * 2.1) * .28 + ruido(x * 4.3, y * 4.3 + 5) * .14;
export const BASE_V = { x: BASE.x, y: 40, z: BASE.z };
export const rio = z => 330 + 110 * Math.sin(z / 260) + 40 * Math.sin(z / 97);
function natural(x, z) { const r = Math.hypot(x, z); let h = 17 + 30 * fbm(x / 430 + 3, z / 430) + 5 * ruido(x / 75, z / 75) + .9 * ruido(x / 21, z / 21); h += suave(650, 1300, r) * 75 * (.45 + .55 * fbm(x / 380 + 40, z / 380)); return h < 6 ? 4 + 2 * Math.exp((h - 6) / 2) : h; }
const comRio = (x, z) => { const h = natural(x, z), d = Math.abs(x - rio(z)) * .93; return d > 120 ? h : lerp(lerp(-2.4, 5.2, suave(9, 27, d)), h, suave(22, 120, d)); };
// ---------- estradas: pontos a cada 5 m, com altura suavizada ----------
export const PONTE = { x: 301, z: -35, y: 7.2 };
function caminho(P, larg, asf) {
  const c = new T.CatmullRomCurve3(P.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal'), n = Math.round(c.getLength() / 5), p = c.getSpacedPoints(n); let y = p.map(q => Math.max(4.6, natural(q.x, q.z)));
  for (let k = 0; k < 60; k++) y = y.map((v, i) => (y[Math.max(0, i - 1)] + v * 2 + y[Math.min(n, i + 1)]) / 4);
  if (asf) y = y.map((v, i) => lerp(PONTE.y, v, suave(26, 130, Math.abs(p[i].x - PONTE.x)))); p.forEach((q, i) => { q.y = y[i]; }); return { p, larg, asf, n };
}
export const ESTRADA = caminho([[-1130, -470], [-860, -430], [-620, -300], [-330, -215], [-120, -120], [60, -68], [180, -36], [235, -35], [301, -35], [367, -35], [440, -40], [600, -90], [820, -210], [1130, -260]], 3.7, true);
export const TRILHA = caminho([[40, 622], [12, 520], [62, 380], [112, 220], [84, 90], [62, -50]], 2.1, false);
export function naEstrada(s, alvo = {}) { const p = ESTRADA.p, i = clamp(s / 5, 0, ESTRADA.n - .001), k = Math.floor(i), a = p[k], b = p[k + 1], t = i - k; alvo.x = lerp(a.x, b.x, t); alvo.y = lerp(a.y, b.y, t); alvo.z = lerp(a.z, b.z, t); alvo.dx = b.x - a.x; alvo.dz = b.z - a.z; const l = Math.hypot(alvo.dx, alvo.dz); alvo.dx /= l; alvo.dz /= l; alvo.inc = (b.y - a.y) / l; return alvo; }
export const sDe = x => { let m = 1e9, r = 0; ESTRADA.p.forEach((p, i) => { const d = Math.abs(p.x - x); if (d < m) { m = d; r = i * 5; } }); return r; };
const baldes = new Map(), bk = (x, z) => (Math.floor(x / 40) + 500) * 1000 + Math.floor(z / 40) + 500;
for (const e of [ESTRADA, TRILHA]) for (const q of e.p) { const k = bk(q.x, q.z); (baldes.get(k) || baldes.set(k, []).get(k)).push([q, e]); }
export function perto(x, z) { let m = 1e9, r = null, e = null; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [q, c] of baldes.get(bk(x + i * 40, z + j * 40)) || []) { const d = Math.hypot(q.x - x, q.z - z); if (d < m) { m = d; r = q; e = c; } } return [m, r, e]; }
// ---------- alturas ----------
const PLANOS = [{ x: BASE.x, z: BASE.z, r: 24, f: 40 }, { x: -205, z: -345, r: 9, f: 16 }, { x: 175, z: -290, r: 9, f: 16 }, { x: -40, z: -430, r: 12, f: 20 }, { x: -390, z: 60, r: 10, f: 18 }]; for (const p of PLANOS) p.y = natural(p.x, p.z);
export const SITIOS = PLANOS;
function calc(x, z) {
  let h = comRio(x, z);
  const [d, q, e] = perto(x, z); if (q && !(e.asf && Math.abs(q.x - PONTE.x) < 25)) h = lerp(q.y - .3, h, suave(e.larg + 6.5, e.larg + 34, d)); for (const p of PLANOS) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + p.f) h = lerp(p.y, h, suave(p.r, p.r + p.f, d)); } return h;
}
export const H = new Float32Array((N + 1) * (N + 1)); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = calc(i * CEL - MEIO, j * CEL - MEIO);
export function altura(x, z) { const u = clamp((x + MEIO) / CEL, 0, N - .001), v = clamp((z + MEIO) / CEL, 0, N - .001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * (N + 1) + i, B = H[k + 1], C = H[k + N + 1]; return a + b < 1 ? H[k] + (B - H[k]) * a + (C - H[k]) * b : H[k + N + 2] + (C - H[k + N + 2]) * (1 - a) + (B - H[k + N + 2]) * (1 - b); }
export function normal(x, z, v = new T.Vector3()) { const e = 4; return v.set(altura(x - e, z) - altura(x + e, z), 2 * e, altura(x, z - e) - altura(x, z + e)).normalize(); }
export function piso(x, z) { const n = Math.abs(x - PONTE.x) < 24 && Math.abs(z - PONTE.z) < 4 ? PONTE.y : -9, [d, q, e] = perto(x, z); let h = Math.max(altura(x, z), n); if (q && e.asf && d < 4.5 && Math.abs(q.x - PONTE.x) > 20) h = Math.max(h, q.y); return h; }
export function visivel(a, b, folga = .5) { for (let i = 1; i < 14; i++) { const t = i / 14; if (altura(lerp(a.x, b.x, t), lerp(a.z, b.z, t)) + folga > lerp(a.y, b.y, t)) return false; } return true; }
// ---------- objetos fixos ----------
export const INST = []; const R = sorteio(11);
const poe = (nome, x, z, ry, y) => { INST.push({ nome, x, z, ry, y: y ?? Math.min(altura(x, z), altura(x + 3, z + 3), altura(x - 3, z - 3), altura(x + 3, z - 3), altura(x - 3, z + 3)) + .25 }); };
poe('base', BASE.x, BASE.z, 0, altura(BASE.x, BASE.z)); poe('ponte', PONTE.x, PONTE.z, Math.PI / 2, PONTE.y - .02);
const VC = ['casa1', 'casa2', 'casa1', 'ruina', 'casa2', 'casa1', 'galpao', 'casa1', 'casa2', 'ruina', 'casa1', 'casa2', 'casa1', 'casa2', 'galpao', 'casa1', 'ruina', 'casa2'];
{ let k = 0; const q = {}; for (let s = sDe(-150); s < sDe(222); s += 26 + R() * 7) for (const l of [1, -1]) { naEstrada(s + l * 6, q); const d = l * (15.5 + R() * 5 + (VC[k % 18] === 'galpao' ? 4 : 0)), x = q.x - q.dz * d, z = q.z + q.dx * d; if (Math.hypot(x - 64, z + 40) < 15) continue; poe(VC[k++ % 18], x, z, Math.atan2(-(q.x - x), -(q.z - z)) + (R() - .5) * .12); } }
for (const [n, x, z, r] of [['casa2', 116, 36, 1.7], ['galpao', 30, 58, -1.5], ['casa1', 128, 96, 1.5], ['ruina', -20, 0, .5], ['galpao', -420, 90, .6], ['ruina', 560, 130, 2], ['casa1', -520, 330, 1], ['galpao', 640, -330, .3]]) poe(n, x, z, r);
export const POSTES = []; { const q = {}; for (let s = sDe(-700); s < sDe(1000); s += 41) { naEstrada(s, q); if (Math.abs(q.x - PONTE.x) < 60) { POSTES.push(null); continue; } const x = q.x - q.dz * 7.6, z = q.z + q.dx * 7.6, y = altura(x, z), ry = Math.atan2(-q.dx, -q.dz); INST.push({ nome: 'poste', x, y, z, ry }); POSTES.push({ x, y, z, ry }); } }
// ---------- arvores ----------
export const CAMPOS = [[-230, 190, 210, 130, .35], [-520, -30, 180, 150, -.25], [230, 380, 150, 170, .1], [-250, 470, 190, 120, -.3], [-60, -260, 170, 100, .3], [620, 60, 190, 160, .2], [-760, -200, 170, 150, -.3], [180, -480, 200, 130, .15], [560, -480, 180, 160, -.2], [-420, -560, 190, 150, .4]];
const noCampo = (x, z, f = 0) => CAMPOS.some(([cx, cz, w, h, a]) => { const c = Math.cos(a), s = Math.sin(a), u = (x - cx) * c + (z - cz) * s, v = -(x - cx) * s + (z - cz) * c; return Math.abs(u) < w / 2 + f && Math.abs(v) < h / 2 + f; });
export const ARV = []; {
  const r = sorteio(5), livre = (x, z) => { const [d, , e] = perto(x, z); return !(d < (e ? e.larg + 5 : 0)) && Math.abs(x - rio(z)) > 27 && Math.hypot(x - BASE.x, z - BASE.z) > 34 && !PLANOS.some(p => Math.hypot(x - p.x, z - p.z) < p.r + 7) && !INST.some(o => o.nome !== 'poste' && Math.hypot(x - o.x, z - o.z) < 13); };
  const poeA = (x, z, t, e) => { if (Math.abs(x) < MEIO - 12 && Math.abs(z) < MEIO - 12 && livre(x, z)) ARV.push({ x, z, y: altura(x, z) - .15, t, e, g: r() * 6.28 }); };
  for (let z = -MEIO; z < MEIO; z += 9) for (let x = -MEIO; x < MEIO; x += 9) { const X = x + r() * 8, Z = z + r() * 8, m = fbm(X / 190 + 7, Z / 190 + 2) + suave(500, 1100, Math.hypot(X, Z)) * .16, a = r(); if (m > .17 + a * .2 && !noCampo(X, Z, 5) && Math.hypot(X - VILA.x, Z - VILA.z) > 120) { const t = ruido(X / 120 + 3, Z / 120) + (r() - .5) * .5 > .05 ? 0 : 1; poeA(X, Z, t, t ? 8 + r() * 5 : 9 + r() * 9); } else if (a > .992) poeA(X, Z, r() > .25 ? 1 : 0, 7 + r() * 5); }
  for (const [cx, cz, w, h, a] of CAMPOS) for (const s of [-1, 1]) if (r() > .35) for (let u = -w / 2; u < w / 2; u += 6 + r() * 7) { const v = s * (h / 2 + 4), c = Math.cos(a), q = Math.sin(a); poeA(cx + u * c - v * q + r() * 2, cz + u * q + v * c, r() > .2 ? 1 : 0, 6 + r() * 5); }
}
const gA = new Map(), ka = (x, z) => (Math.floor(x / 16) + 200) * 1000 + Math.floor(z / 16) + 200; ARV.forEach(a => { const k = ka(a.x, a.z); (gA.get(k) || gA.set(k, []).get(k)).push(a); });
// ---------- colisao ----------
const gC = new Map();
export function criarCaixas(cx) { for (const o of INST) for (const [x, y, z, a, b, c] of cx[o.nome] || []) { const s = Math.sin(o.ry), k = Math.cos(o.ry), X = o.x + x * k - y * s, Z = o.z - x * s - y * k, r = Math.hypot(a, b) / 2 + 1, q = { x: X, y: o.y + z, z: Z, hx: a / 2, hy: c / 2, hz: b / 2, s, c: k }; for (let i = Math.floor((X - r) / 16); i <= Math.floor((X + r) / 16); i++) for (let j = Math.floor((Z - r) / 16); j <= Math.floor((Z + r) / 16); j++) { const kk = (i + 200) * 1000 + j + 200; (gC.get(kk) || gC.set(kk, []).get(kk)).push(q); } } }
export function colide(p, r) {
  if (p.y < AGUA) return 'agua'; if (p.y < altura(p.x, p.z) + r * .6 || (p.y < 60 && p.y < piso(p.x, p.z) + r * .6 && p.y > PONTE.y - .9)) return 'chao';
  for (const b of gC.get(ka(p.x, p.z)) || []) { const dx = p.x - b.x, dz = p.z - b.z; if (Math.abs(dx * b.c - dz * b.s) < b.hx + r && Math.abs(p.y - b.y) < b.hy + r && Math.abs(dx * b.s + dz * b.c) < b.hz + r) return 'parede'; }
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const a of gA.get(ka(p.x + i * 8, p.z + j * 8)) || []) { const h = (p.y - a.y) / a.e; if (h > 1 || h < 0) continue; const d = Math.hypot(p.x - a.x, p.z - a.z); if (d < .16 + r) return 'arvore'; if (a.t ? h > .45 && d < a.e * .15 : h > .15 && d < a.e * .17 * (1.05 - h)) return 'arvore'; }
  return null;
}
// ---------- montagem visual ----------
const tex = {}; export { tex };
export async function texturas(lista, passo) {
  const carga = new T.TextureLoader(); await Promise.all(lista.map(async n => { const t = tex[n] = await carga.loadAsync(`assets/${n}.webp`); if (n !== 'ceu' && n !== 'plantas' && n !== 'fumaca') t.wrapS = t.wrapT = T.RepeatWrapping; if (!['ruido', 'pintura', 'ceu'].includes(n)) t.colorSpace = T.SRGBColorSpace; t.anisotropy = ['grama', 'seco', 'terra', 'asfalto'].includes(n) ? 4 : 2; if (n === 'ceu') { t.wrapS = T.RepeatWrapping; t.generateMipmaps = false; t.minFilter = T.LinearFilter; } passo?.(); }));
}
function mascara() {   // R terra, G capim seco, B sombra e chao de mata
  const n = 2048, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), e = n / TAM; g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.setTransform(e, 0, 0, e, n / 2, n / 2); g.globalCompositeOperation = 'lighter'; const r = sorteio(9);
  for (const [x, z, w, h, a] of CAMPOS) { g.save(); g.translate(x, z); g.rotate(a); const t = r(); g.fillStyle = t > .7 ? 'rgb(190,40,0)' : `rgb(${20 + r() * 30 | 0},${130 + r() * 120 | 0},0)`; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = 'rgba(90,0,30,.35)'; for (let u = -h / 2; u < h / 2; u += 4.6) g.fillRect(-w / 2, u, w, 1.5); g.restore(); }
  g.lineJoin = g.lineCap = 'round'; const risca = (E, l, s) => { g.strokeStyle = s; g.lineWidth = l; g.beginPath(); E.p.forEach((q, i) => i ? g.lineTo(q.x, q.z) : g.moveTo(q.x, q.z)); g.stroke(); }; for (const [l, a] of [[17, .22], [12, .4], [9, .6]]) risca(ESTRADA, l, `rgba(255,0,0,${a})`); for (const [l, a] of [[9, .2], [6, .35], [4.4, .7]]) risca(TRILHA, l, `rgba(255,0,0,${a})`); risca(TRILHA, .8, 'rgba(0,120,0,.6)');
  const mancha = (x, z, q, cor) => { const f = g.createRadialGradient(x, z, 0, x, z, q); f.addColorStop(0, cor + ',1)'); f.addColorStop(.5, cor + ',.7)'); f.addColorStop(1, cor + ',0)'); g.fillStyle = f; g.fillRect(x - q, z - q, q * 2, q * 2); };
  for (const p of PLANOS) mancha(p.x, p.z, p.r * 1.5, 'rgba(215,0,0'); for (const o of INST) if (o.nome !== 'poste' && o.nome !== 'ponte' && o.nome !== 'base') { mancha(o.x, o.z, 13, 'rgba(120,20,0'); mancha(o.x, o.z, 8, 'rgba(0,0,120'); }
  for (const a of ARV) { const d = a.e * .42; mancha(a.x - SOL.x * a.e * .5, a.z - SOL.z * a.e * .5, d * 1.05, 'rgba(0,0,105'); mancha(a.x, a.z, d * .75, 'rgba(10,0,70'); }
  const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; return t;
}
export function terreno(cena, mats) {
  const g = new T.Group(), NN = new Float32Array(H.length * 3), v = new T.Vector3(); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { normal(i * CEL - MEIO, j * CEL - MEIO, v); v.toArray(NN, (j * (N + 1) + i) * 3); }
  const m = new T.MeshLambertMaterial(); tex.mascara = mascara();
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { tG: { value: tex.grama }, tS: { value: tex.seco }, tT: { value: tex.terra }, tM: { value: tex.mata }, tR: { value: tex.ruido }, tX: { value: tex.mascara } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position; vN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vN; uniform sampler2D tG,tS,tT,tM,tR,tX;').replace('#include <map_fragment>', `vec2 q = vP.xz; vec3 r1 = texture2D(tR, q/310.).rgb, r2 = texture2D(tR, q/37.).rgb; vec4 k = texture2D(tX, q/${TAM}.+.5);
      vec3 G = texture2D(tG, q/4.3).rgb*.55 + texture2D(tG, q.yx/19.).rgb*.55; vec3 S = texture2D(tS, q/5.1).rgb*.6 + texture2D(tS, q.yx/27.).rgb*.45; vec3 E = texture2D(tT, q/6.).rgb*.6 + texture2D(tT, q.yx/31.).rgb*.45; vec3 M = texture2D(tM, q/6.5).rgb;
      G *= mix(vec3(1.05,1.25,.85), vec3(1.75,1.55,1.05), r1.g) * (.78+.56*r2.b); float seco = smoothstep(.46,.78, r1.b*.55 + r2.g*.5) * .5; vec3 c = mix(G, S*vec3(1.45,1.5,1.25), clamp(max(seco, k.g*1.05), 0., 1.));
      c = mix(c, M, smoothstep(.12,.62, k.b)*.8*(1.-k.r)); float t = clamp(k.r*1.25 + (r2.b-.5)*.7*step(.03,k.r), 0., 1.); t = max(t, smoothstep(.86,.70, normalize(vN).y + (r2.g-.5)*.12)); t = max(t, smoothstep(3.2,1.4, vP.y + r2.g)); c = mix(c, E*(.85+.3*r2.g), t); c *= 1. - .62*smoothstep(.05,1., k.b); c *= mix(1., .62, smoothstep(1.6,.5, vP.y)); diffuseColor.rgb *= c;`); };
  calor(m, '.225 + .10*t + .07*(r1.g-.5) + .06*(r2.b-.5) - .05*k.b + .03*k.g + .10*(dot(c,vec3(.33))-.10) + .10*(normalize(vN).y-.93) + .05*smoothstep(3.4,1.4,vP.y)');
  const C = 32, idx = []; for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { const a = j * (C + 1) + i; idx.push(a, a + C + 1, a + 1, a + 1, a + C + 1, a + C + 2); } const ix = new T.BufferAttribute(new Uint16Array(idx), 1);
  for (let b = 0; b < N / C; b++) for (let a = 0; a < N / C; a++) { const P = new Float32Array((C + 1) ** 2 * 3), Q = new Float32Array(P.length); let k = 0; for (let j = 0; j <= C; j++) for (let i = 0; i <= C; i++) { const n = (b * C + j) * (N + 1) + a * C + i; P[k] = (a * C + i) * CEL - MEIO; P[k + 1] = H[n]; P[k + 2] = (b * C + j) * CEL - MEIO; Q[k] = NN[n * 3]; Q[k + 1] = NN[n * 3 + 1]; Q[k + 2] = NN[n * 3 + 2]; k += 3; } const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(P, 3)); q.setAttribute('normal', new T.BufferAttribute(Q, 3)); q.setIndex(ix); q.computeBoundingSphere(); const o = new T.Mesh(q, m); o.receiveShadow = true; o.matrixAutoUpdate = false; g.add(o); }
  { // serra ao longe
    const n = 72, L = 6400, p = new T.PlaneGeometry(L, L, n, n).rotateX(-Math.PI / 2), a = p.attributes.position, c = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), d = Math.max(Math.abs(x), Math.abs(z)); a.setY(i, d < MEIO - 40 ? -60 : natural(x, z) + suave(1300, 3000, d) * 150 * (.5 + .5 * ruido(x / 700, z / 700))); const f = .75 + .25 * ruido(x / 160, z / 160); c.set([.055 * f, .075 * f, .032 * f], i * 3); } p.setAttribute('color', new T.BufferAttribute(c, 3)); p.computeVertexNormals(); g.add(new T.Mesh(p, calor(new T.MeshLambertMaterial({ vertexColors: true }), '.2 + .6*vColor.g'))); }
  { // asfalto: fita com acostamento
    const P = [], U = [], I = [], pf = [[-5.4, -1.1], [-3.7, 0], [0, .06], [3.7, 0], [5.4, -1.1]]; ESTRADA.p.forEach((q, i) => { const a = ESTRADA.p[Math.max(0, i - 1)], b = ESTRADA.p[Math.min(ESTRADA.n, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / l, dz = (b.z - a.z) / l, pt = Math.abs(q.x - PONTE.x) < 24; for (const [u, h] of pf) { P.push(q.x - dz * u * (pt && Math.abs(u) > 4 ? .7 : 1), q.y + (pt ? Math.max(h, 0) + .02 : h), q.z + dx * u * (pt && Math.abs(u) > 4 ? .7 : 1)); U.push(u / 6, i * 5 / 6); } if (i) { const k = i * 5; for (let j = 0; j < 4; j++) I.push(k + j - 5, k + j - 4, k + j, k + j - 4, k + j + 1, k + j); } });
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeVertexNormals(); const a = new T.MeshLambertMaterial({ map: tex.asfalto, side: T.DoubleSide });
    a.onBeforeCompile = s => { s.uniforms.tR = { value: tex.ruido }; s.uniforms.tT = { value: tex.terra }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tR,tT;').replace('#include <map_fragment>', '#include <map_fragment>\n float X = vMapUv.x*6.; vec3 n = texture2D(tR, vMapUv*.35).rgb; float g = texture2D(tR, vMapUv*2.).g; float fx = smoothstep(.09,.06,abs(X))*step(.45,fract(vMapUv.y*.75)) + smoothstep(.08,.05,abs(abs(X)-3.25)); diffuseColor.rgb *= .75+.5*n.g; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55), fx*smoothstep(.38,.6,g)*.75); diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(tT, vMapUv).rgb, smoothstep(3.3,3.9,abs(X)+(n.b-.5)*1.6)); diffuseColor.rgb *= 1.-.22*smoothstep(.5,.1,abs(abs(X)-1.7));'); };
    calor(a, '.40 + .05*(n.g-.5) - .13*smoothstep(3.3,3.9,abs(X)+(n.b-.5)*1.6) + .03*smoothstep(.5,.1,abs(abs(X)-1.7))');
    const o = new T.Mesh(q, a); o.receiveShadow = true; g.add(o); }
  { // rio
    const a = new T.MeshStandardMaterial({ color: 0x1c2a22, roughness: .06, metalness: .0, envMapIntensity: 1.6 }), t = a.userData.t = { value: 0 }; a.onBeforeCompile = s => { s.uniforms.tR = { value: tex.ruido }; s.uniforms.uT = t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; uniform sampler2D tR; uniform float uT;').replace('#include <normal_fragment_maps>', 'vec2 w = (texture2D(tR, vP.xz/23.+vec2(0,uT*.02)).gb + texture2D(tR, vP.zx/11.-vec2(uT*.03,0)).bg - 1.)*.10; normal = normalize((viewMatrix*vec4(w.x,1.,w.y,0.)).xyz);'); };
    calor(a, '.345 + .25*w.x');
    const o = new T.Mesh(new T.PlaneGeometry(700, TAM + 600).rotateX(-Math.PI / 2).translate(330, AGUA, 0), a); g.add(o); g.userData.agua = t; }
  { // fios
    const P = []; for (let i = 1; i < POSTES.length; i++) { const a = POSTES[i - 1], b = POSTES[i]; if (!a || !b) continue; for (const x of [-1.15, -.45, .45, 1.15]) { const A = [a.x + x * Math.cos(a.ry), a.y + 8.6, a.z - x * Math.sin(a.ry)], B = [b.x + x * Math.cos(b.ry), b.y + 8.6, b.z - x * Math.sin(b.ry)]; let u = A; for (let k = 1; k <= 7; k++) { const t = k / 7, w = [lerp(A[0], B[0], t), lerp(A[1], B[1], t) - Math.sin(t * Math.PI) * .8, lerp(A[2], B[2], t)]; P.push(...u, ...w); u = w; } } } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.add(new T.LineSegments(q, calor(new T.LineBasicMaterial({ color: 0x0a0a0a }), '.14', { luz: false }))); }
  cena.add(g); return g;
}
export function construcoes(cena, modelos) {
  const M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), u = new T.Vector3(1, 1, 1), por = {}; for (const o of INST) (por[o.nome] ||= []).push(o);
  for (const [n, L] of Object.entries(por)) modelos[n].traverse(o => { if (!o.isMesh) return; const i = new T.InstancedMesh(o.geometry, o.material, L.length); L.forEach((p, k) => i.setMatrixAt(k, M.compose(new T.Vector3(p.x, p.y, p.z), q.setFromEuler(e.set(0, p.ry, 0)), u))); i.castShadow = i.receiveShadow = true; i.computeBoundingSphere(); cena.add(i); });
}
export function ceu(cena, rend) {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...G, t: { value: tex.ceu }, sol: { value: SOL } }, vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform sampler2D t; uniform vec3 sol, uNeb; uniform float uTerm, uNoite; float hs(vec3 p){ p = fract(p*vec3(.1031,.103,.0973)); p += dot(p, p.yxz+33.33); return fract((p.x+p.y)*p.z); } void main(){ vec3 n = normalize(d); float e = asin(clamp(n.y,-1.,1.))/1.5708; vec3 c = textureLod(t, vec2(atan(n.z,n.x)/6.28319+.5, max(e,.004)), 0.).rgb; c = c*c*4.; float s = max(dot(n, normalize(vec3(sol.x,.15,sol.z))),0.); c += vec3(1.,.72,.42)*(pow(s,700.)*6.+pow(s,24.)*.22); vec3 nb = uNeb*(1.+.35*pow(s,4.)); float nu = dot(c,vec3(.33)); if (uNoite > .5) { float m = max(dot(n,sol),0.); vec3 g = n*170., b = floor(g); float e1 = hs(b), nv = smoothstep(.95,.35,nu); c = vec3(.012,.018,.032) + vec3(.045,.060,.090)*nu*nu; c += vec3(.8,.9,1.)*step(.9965,e1)*smoothstep(.42,.05,length(g-b-.5))*nv*(.3+fract(e1*911.)*.9); c += vec3(.95,1.,1.05)*(smoothstep(.99984,.99989,m)*2.4 + pow(m,900.)*.10 + pow(m,40.)*.02); } gl_FragColor = vec4(mix(nb, c, smoothstep(-.005,.085,e)),1.); if (uTerm > .5) gl_FragColor.rgb = vec3(mix(.17,.035+.05*nu,smoothstep(-.02,.30,e))); }` });
  const o = new T.Mesh(new T.SphereGeometry(1, 48, 24), m); o.frustumCulled = false; o.renderOrder = -1; cena.add(o);
  const p = new T.PMREMGenerator(rend), s2 = new T.Scene(); const m2 = m.clone(); m2.uniforms.t.value = tex.ceu; m2.vertexShader = 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }'; m2.fragmentShader = m2.fragmentShader.replace('gl_FragColor =', 'if (n.y < 0.) c = vec3(.10,.10,.06); gl_FragColor =').replace('smoothstep(-.005,.085,e)', 'n.y < 0. ? 1. : smoothstep(-.005,.085,e)').replace('*6.+', '*1.+'); s2.add(new T.Mesh(new T.SphereGeometry(10, 32, 16), m2)); cena.environment = p.fromScene(s2, 0, .1, 50).texture; cena.environmentIntensity = .55; p.dispose();
  cena.fog = new T.FogExp2(NEBLINA, DENS); const hem = new T.HemisphereLight(0xb9cbe4, 0x5b5236, 1.55), l = new T.DirectionalLight(0xffd3a0, 4.1); l.position.copy(SOL).multiplyScalar(300); cena.add(hem, l, l.target); l.userData.hem = hem; return l;
}
const LUA = new T.Color(0x9fbcff), TARDE = new T.Color(0xffd3a0);
export function hora(cena, l, noite) { G.uNoite.value = noite ? 1 : 0; G.uNeb.value.copy(noite ? ESCURO : DIA); cena.fog.color.copy(G.uNeb.value); l.color.copy(noite ? LUA : TARDE); l.intensity = noite ? 1.05 : 4.1; l.userData.hem.intensity = noite ? .20 : 1.55; cena.environmentIntensity = noite ? .05 : .55; }
