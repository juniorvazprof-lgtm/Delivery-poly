// Texturas de 16x16 pintadas na hora, ponto a ponto. Nenhuma imagem de fora.
import { casas } from './formas.js';
import { TILES, INFO, sorteio } from './mundo.js';

const mist = (L, r) => L[(r() * L.length) | 0];
const TERRA = ['#8a5a34', '#7b4f2d', '#96643b', '#6e4627', '#8a5a34'];
const GRAMA = ['#76a63a', '#6d9b34', '#82b344', '#638f30', '#8cbd4e', '#76a63a'];
const PEDRA = ['#85868c', '#7a7b82', '#909198', '#85868c', '#6f7077'];
const base = (P, r) => (x, y) => mist(P, r);
const planta = (cor, miolo) => (x, y) => {
  if (x >= 7 && x <= 8 && y > 7) return '#3f8a2a';
  if ((x === 5 && y > 10) || (x === 10 && y > 11) || (x === 6 && y === 13) || (x === 9 && y === 14)) return '#57a336';
  const d = Math.abs(x - 7.5) + Math.abs(y - 4.5);
  if (d <= 1) return miolo;
  return d <= 4 && Math.abs(x - 7.5) < 3.2 && Math.abs(y - 4.5) < 3.2 && !(Math.abs(Math.abs(x - 7.5) - Math.abs(y - 4.5)) < .5 && d > 3) ? cor[(x + y) % cor.length] : null;
};
const TINTA = {
  grama: r => base(GRAMA, r), terra: r => base(TERRA, r), areia: r => base(['#cdb878', '#c2ac6b', '#d8c487'], r),
  gramaLado: r => { const h = Array.from({ length: 16 }, () => 3 + (r() * 3 | 0)); return (x, y) => y < h[x] ? mist(GRAMA, r) : y === h[x] ? '#5b3a20' : mist(TERRA, r); },
  pedra: r => (x, y) => (y === 5 && x > 2 && x < 9) || (y === 11 && x > 7) || (x === 9 && y > 5 && y < 11) ? '#66676e' : mist(PEDRA, r),
  paralelo: r => (x, y) => { const l = (y / 5) | 0, d = (x + l * 4) % 8; return y % 5 === 4 || d === 7 ? '#57585f' : y % 5 === 0 ? '#9a9ba3' : mist(PEDRA, r); },
  tabua: r => (x, y) => y % 4 === 3 ? '#7d4c22' : (x === ((y >> 2) * 7 + 3) % 16) ? '#8c5729' : mist(['#b5753b', '#bd7d42', '#ab6c34', '#b5753b'], r),
  anel: r => (x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d > 6.6 ? '#6d4526' : (d | 0) % 2 ? '#c79a5e' : '#e0b878'; },
  casca: r => { const c = Array.from({ length: 16 }, () => mist(['#6d4526', '#5e3a1f', '#7a5030'], r)); return (x, y) => r() < .15 ? '#54331b' : c[x]; },
  folha: r => (x, y) => (x % 4 === 0 && y % 4 === 0) || r() < .12 ? '#2f6a1c' : mist(['#4e9a2b', '#5aab33', '#458b25', '#68ba3c'], r),
  minerio: r => { const m = new Set(); for (const [a, b] of [[3, 3], [11, 5], [6, 10], [12, 12]]) for (let k = 0; k < 9; k++) m.add((a + (r() * 3 | 0)) + ',' + (b + (r() * 3 | 0))); return (x, y) => m.has(x + ',' + y) ? mist(['#e8803c', '#ffa65a', '#c65f24'], r) : mist(PEDRA, r); },
  telha: r => (x, y) => { const l = y >> 2, d = (x + (l % 2) * 4) % 8; return y % 4 === 3 ? '#7f2a1a' : d === 7 ? '#8f3221' : y % 4 === 0 ? '#cf5a40' : mist(['#b5432c', '#bd4b33', '#a93c27'], r); },
  janela: r => (x, y) => x < 2 || x > 13 || y < 2 || y > 13 ? '#8a5527' : x === 7 || x === 8 || y === 7 || y === 8 ? '#9a6230' : x + y < 14 ? '#ffe48c' : '#ffc850',
  lavrada: r => (x, y) => x % 5 === 0 ? '#3f2614' : mist(['#5d3a20', '#6a4426', '#553419'], r),
  base: r => base(['#3c3c44', '#2e2e35', '#4a4a53'], r),
  capim: r => { const h = Array.from({ length: 16 }, (_, x) => x % 2 ? 0 : 4 + (r() * 9 | 0)); return (x, y) => h[x] && 15 - y < h[x] ? (y < 8 ? '#97cb4c' : '#6b9c2f') : null; },
  margarida: () => planta(['#ffffff', '#e8ecf4'], '#f4b92c'), amarela: () => planta(['#ffd23e', '#f5bd22'], '#d98a1a'),
  papoula: () => planta(['#e23b2e', '#c92c22'], '#3a1512'),
  roxa: () => (x, y) => x >= 7 && x <= 8 && y > 9 ? '#3f8a2a' : y < 11 && Math.abs(x - 7.5) < 1 + y * .28 && (x + y) % 3 ? ((x + y) % 2 ? '#a46be0' : '#8a50c9') : null,
  cenoura: () => (x, y) => y > 11 ? (Math.abs(x - 7.5) < 3 - (y - 11) * .5 ? '#ee7d22' : null) : y > 2 && (x * 5 + y * 3) % 7 < 3 && Math.abs(x - 7.5) < 6 - Math.abs(y - 6) * .6 ? (x % 2 ? '#4fae35' : '#3c9128') : null,
  tocha: r => (x, y) => x === 7 || x === 8 ? (y < 5 ? null : y < 8 ? '#ffd23e' : '#7a5030') : null,
  chama: () => (x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return d < 4 ? '#fff3b0' : d < 7 ? '#ffc93c' : '#ff8a24'; },
  trilho: () => (x, y) => y === 3 || y === 12 ? '#b9bcc6' : y === 4 || y === 13 ? '#6c6f79' : x % 5 < 2 && y > 0 && y < 15 ? '#6d4526' : null,
};
const DESENHO = {};
for (const nome of TILES) {
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d'), f = TINTA[nome](sorteio(nome.length * 31 + nome.charCodeAt(0)));
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const k = f(x, y); if (k) { g.fillStyle = k; g.fillRect(x, y, 1, 1); } }
  DESENHO[nome] = c;
}
export function atlas() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  TILES.forEach((n, i) => g.drawImage(DESENHO[n], (i % 8) * 16, (i >> 3) * 16));
  return c;
}
export function agua() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = sorteio(3);
  for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) {
    const t = Math.PI * 2 / 64, v = Math.sin(x * t * 2 + 2 * Math.sin(y * t * 2)) + Math.sin(y * t * 3 + 1.6 * Math.sin(x * t)) + r() * .35;
    g.fillStyle = v > 2.05 ? '#a9ecf2' : v > 1.6 ? '#58c3d8' : v > 0 ? '#2a93b6' : '#22809f'; g.fillRect(x, y, 2, 2);
  }
  return c;
}
// Ícone: um cubo visto de canto, com a própria textura do bloco
export function icone(b, w = 64) {
  const c = document.createElement('canvas'); c.width = c.height = w;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  if (b === 30) { g.drawImage(DESENHO.casca, 4, 0, 4, 10, w * .43, w * .4, w * .14, w * .48); g.drawImage(DESENHO.chama, w * .38, w * .14, w * .24, w * .28); return c; }
  if (b === 31) { g.fillStyle = '#7d4c22'; for (const [x, y, l, k] of [[.2, .16, .14, .7], [.66, .16, .14, .7]]) g.drawImage(DESENHO.casca, w * x, w * y, w * l, w * k); for (const y of [.3, .56]) g.drawImage(DESENHO.tabua, 0, 0, 16, 4, w * .06, w * y, w * .88, w * .14); return c; }
  const T = INFO[b].t, a = w * .42, h = w * .22, s = w * .44, X = w / 2, Y = w * .06;
  const face = (nome, m, luz) => { g.setTransform(...m); g.drawImage(DESENHO[nome], 0, 0); g.fillStyle = `rgba(0,0,0,${luz})`; g.fillRect(0, 0, 16, 16); };
  face(T[0], [a / 16, h / 16, -a / 16, h / 16, X, Y], 0);
  face(T[1], [a / 16, h / 16, 0, s / 16, X - a, Y + h], .12);
  face(T[1], [a / 16, -h / 16, 0, s / 16, X, Y + 2 * h], .34);
  return c;
}
export function picareta(w = 64, cor = '#d6dbe4') {
  const c = document.createElement('canvas'); c.width = c.height = w;
  const g = c.getContext('2d'), u = w / 16, p = (x, y, k) => { g.fillStyle = k; g.fillRect(x * u, y * u, u + .5, u + .5); };
  for (let i = 0; i < 10; i++) { p(3 + i, 13 - i, '#8a5527'); p(4 + i, 13 - i, '#6d4526'); }
  for (const [x, y] of [[5, 2], [6, 2], [7, 2], [8, 2], [9, 3], [10, 3], [11, 4], [12, 5], [12, 6], [13, 7], [13, 8], [13, 9], [13, 10]]) { p(x, y, cor); p(x + (y > 5 ? -1 : 0), y + (y > 5 ? 0 : 1), '#9aa1b0'); }
  return c;
}

// Ícone de uma forma: a própria obra em miniatura
export function miniatura(forma, w = 96) {
  const M = { bloco: [0, 0, 1], linha: [3, 0, 1], parede: [3, 3, 2], piso: [2, 2, 1], telhado: [3, 4, 1] }[forma];
  const L = casas(forma, [0, 0, 0], [M[0], 0, M[1]], M[2]).L.sort((a, b) => a[0] + a[2] + a[1] - b[0] - b[2] - b[1]);
  const c = document.createElement('canvas'), g = c.getContext('2d'), cubo = icone(forma === 'telhado' ? 8 : 4, 64), t = 64;
  const p = L.map(([x, y, z]) => [(x - z) * t * .42, (x + z) * t * .22 - y * t * .44]);
  const x0 = Math.min(...p.map(q => q[0])), y0 = Math.min(...p.map(q => q[1])), l = Math.max(...p.map(q => q[0])) - x0 + t, a = Math.max(...p.map(q => q[1])) - y0 + t, k = w / Math.max(l, a);
  c.width = c.height = w; g.setTransform(k, 0, 0, k, (w - l * k) / 2, (w - a * k) / 2); for (const [x, y] of p) g.drawImage(cubo, x - x0, y - y0);
  return c;
}
