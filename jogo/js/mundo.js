// Cenário: pátio e galpão feitos de caixas. Cada caixa também é um colisor.
import * as T from 'three';
import { carregar, sombra } from './modelos.js';

export const caixas = [];            // {min:[x,y,z],max:[x,y,z]}
export const limites = { x0: -17, x1: 17, z0: -27, z1: 14 };

let semente = 7; const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
function textura(base, manchas, blocos) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < manchas; i++) {
    const x = rnd() * 512, y = rnd() * 512, r = 15 + rnd() * 90, e = rnd() > .45 ? '0,0,0' : '255,250,235';
    for (const [dx, dy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) {
      const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); q.addColorStop(0, `rgba(${e},.09)`); q.addColorStop(1, `rgba(${e},0)`);
      g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
  const d = g.getImageData(0, 0, 512, 512); for (let i = 0; i < d.data.length; i += 4) { const n = (rnd() - .5) * 26; for (let k = 0; k < 3; k++) d.data[i + k] += n; } g.putImageData(d, 0, 0);
  if (blocos) { g.strokeStyle = 'rgba(0,0,0,.33)'; g.lineWidth = 3; for (let y = 0; y < 8; y++) { g.strokeRect(-9, y * 64, 530, 64); for (let x = 0; x < 5; x++) { g.beginPath(); g.moveTo(x * 128 + (y % 2) * 64, y * 64); g.lineTo(x * 128 + (y % 2) * 64, y * 64 + 64); g.stroke(); } } }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
const mat = (map, color, rough = .92, metal = 0) => new T.MeshStandardMaterial({ map, color, roughness: rough, metalness: metal });

export async function criarMundo(cena) {
  const tc = textura('#a3a097', 90), tb = textura('#b0aca0', 60, true), tm = textura('#8f8578', 70);
  const M = { chao: mat(tc, 0x8d8c86), piso: mat(tc, 0x5d5c58, .7), muro: mat(tb, 0xb7b1a2), dentro: mat(tb, 0x77756c), teto: mat(tc, 0x4a4a48), madeira: mat(tm, 0xa07a4c), ferro: mat(tm, 0x54666b, .55), tambor: mat(tm, 0x9a4a34, .6) };

  function caixa(x, y, z, w, h, d, m, colide = true) {
    const g = new T.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {      // UV em metros, para a textura não esticar
      const X = p.getX(i) + x, Y = p.getY(i) + y, Z = p.getZ(i) + z;
      Math.abs(n.getX(i)) > .5 ? uv.setXY(i, Z / 3, Y / 3) : Math.abs(n.getY(i)) > .5 ? uv.setXY(i, X / 3, Z / 3) : uv.setXY(i, X / 3, Y / 3);
    }
    const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; cena.add(o);
    if (colide) caixas.push({ min: [x - w / 2, y - h / 2, z - d / 2], max: [x + w / 2, y + h / 2, z + d / 2] });
    return o;
  }
  // parede reta com vãos [inicio, fim, base, topo]
  function parede(eixo, fixo, a, b, m, vaos = [], H = 3.6, e = .25) {
    const peca = (s, t, y0, y1) => { if (t - s < .01 || y1 - y0 < .01) return; const c = (s + t) / 2, y = (y0 + y1) / 2; eixo === 'x' ? caixa(c, y, fixo, t - s, y1 - y0, e, m) : caixa(fixo, y, c, e, y1 - y0, t - s, m); };
    let s = a; for (const [i, f, y0, y1] of vaos) { peca(s, i, 0, H); peca(i, f, 0, y0); peca(i, f, y1, H); s = f; } peca(s, b, 0, H);
  }

  caixa(0, -.1, -6.5, 60, .2, 60, M.chao, false);
  caixa(0, .005, -13, 24, .02, 22, M.piso, false);
  caixas.push({ min: [-40, -1, -40], max: [40, 0, 40] });
  // muro do terreno
  parede('x', 14, -17, 17, M.muro, [], 3); parede('x', -27, -17, 17, M.muro, [], 3);
  parede('z', -17, -27, 14, M.muro, [], 3); parede('z', 17, -27, 14, M.muro, [], 3);
  // galpão x[-12,12] z[-24,-2]
  const P = 2.3;
  parede('x', -2, -12, 12, M.muro, [[-9, -6, 1, 2.4], [-1.1, 1.1, 0, P], [6, 9, 1, 2.4]]);
  parede('x', -24, -12, 12, M.muro, [[-8, -6.4, 0, P], [3, 6, 1, 2.4]]);
  parede('z', -12, -24, -2, M.muro, [[-18, -15, 1, 2.4], [-8, -6, 1, 2.4]]);
  parede('z', 12, -24, -2, M.muro, [[-19, -17.4, 0, P], [-9, -6, 1, 2.4]]);
  parede('x', -11, -12, 12, M.dentro, [[-7, -5.4, 0, P], [4, 5.6, 0, P]]);
  parede('z', 0, -24, -11, M.dentro, [[-18.5, -16.9, 0, P]]);
  // telhado com claraboias
  for (const [x0, x1, z0, z1] of [[-12, 12, -5, -1.8], [-12, -4, -8, -5], [-1, 12, -8, -5], [-12, 12, -15, -8], [-12, 5, -18, -15], [9, 12, -18, -15], [-12, 12, -24.2, -18]]) caixa((x0 + x1) / 2, 3.7, (z0 + z1) / 2, x1 - x0, .2, z1 - z0, M.teto);
  // cobertura
  for (const [x, z, w, h, d] of [[-4, 4, 1.2, 1.2, 1.2], [-4.2, 2.9, .8, .8, .8], [9, 1.5, 1.4, 1.4, 1.4], [3, -6.5, 1.3, 1.1, 1.3], [-8, -6, 1.2, 1.2, 2], [-8, -14.5, 2.2, 1.1, .9], [-4, -21, 1.2, 1.2, 1.2], [7, -14, 1.2, 1.2, 1.2], [7.2, -14, .8, 2, .8], [3, -21, 2.4, 1.1, 1]]) caixa(x, h / 2 + .01, z, w, h, d, M.madeira);
  for (const [x, z] of [[9.6, -4], [10.3, -4.4], [-10.8, -12.2], [10.9, -22.7], [-14.5, -10], [14.6, -6]]) {
    const o = new T.Mesh(new T.CylinderGeometry(.3, .3, .9, 20), M.tambor); o.position.set(x, .46, z); o.castShadow = o.receiveShadow = true; cena.add(o);
    caixas.push({ min: [x - .28, 0, z - .28], max: [x + .28, .92, z + .28] });
  }
  for (const x of [-6, 6]) for (const z of [-6.5, -17.5]) caixa(x, 1.8, z, .3, 3.6, .3, M.ferro);
  // carros
  for (const [nome, x, z, g] of [['sedan', 6, 6.5, .5], ['van', -10, 6, 1.45]]) {
    const o = sombra((await carregar(`modelos/${nome}.glb`)).scene); o.scale.multiplyScalar(1.45); o.position.set(x, 0, z); o.rotation.y = g; cena.add(o); o.updateMatrixWorld(true);
    o.traverse(m => { if (m.isMesh) m.material.color.set(0x8a8a88); });
    const l = 1.9, c = Math.cos(g), s = Math.sin(g);      // três cubos seguem a diagonal do carro
    for (const k of [-.65, 0, .65]) caixas.push({ min: [x + s * l * k - .85, 0, z + c * l * k - .85], max: [x + s * l * k + .85, 1.6, z + c * l * k + .85] });
  }

  // luz
  cena.background = new T.Color(0xc9d2d6); cena.fog = new T.Fog(0xc9d2d6, 25, 90);
  cena.add(new T.HemisphereLight(0xcfdcea, 0x6b6253, 1.05));
  const sol = new T.DirectionalLight(0xffe6c2, 4); sol.position.set(17, 22, 6); sol.target.position.set(0, 0, -7); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, far: 70 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = .03; cena.add(sol, sol.target);
  const lampadas = [[-6, -17], [0, -4], [6, -20]].map(([x, z]) => {
    const l = new T.PointLight(0xffe2b0, 9, 13, 1.6); l.position.set(x, 3.2, z); cena.add(l);
    const b = new T.Mesh(new T.BoxGeometry(1.2, .06, .16), new T.MeshBasicMaterial({ color: new T.Color(5, 4.4, 3.4) })); b.position.set(x, 3.5, z); cena.add(b); return l;
  });
  return { tick(t) { lampadas[2].intensity = Math.sin(t * 23) * Math.sin(t * 7.1) > .55 ? 1 : 9; } };
}

// raio contra as caixas; devolve {t, n} ou null
export function raio(o, d, max = 100) {
  let melhor = null, tm = max; const O = [o.x, o.y, o.z], D = [d.x, d.y, d.z];
  for (const c of caixas) {
    let a = 0, b = tm, eixo = -1;
    for (let i = 0; i < 3 && a <= b; i++) {
      if (Math.abs(D[i]) < 1e-9) { if (O[i] < c.min[i] || O[i] > c.max[i]) b = -1; continue; }
      let p = (c.min[i] - O[i]) / D[i], q = (c.max[i] - O[i]) / D[i]; if (p > q) [p, q] = [q, p];
      if (p > a) { a = p; eixo = i; } b = Math.min(b, q);
    }
    if (a <= b && eixo >= 0 && a < tm) { tm = a; const n = new T.Vector3(); n.setComponent(eixo, -Math.sign(D[eixo])); melhor = { t: a, n }; }
  }
  return melhor;
}
export function visivel(a, b) { const d = b.clone().sub(a), l = d.length(); return !raio(a, d.divideScalar(l), l); }

// empurra um círculo (jogador ou inimigo) para fora das caixas
export function colidir(p, r) {
  for (let k = 0; k < 3; k++) for (const c of caixas) {
    if (c.max[1] < .3 || c.min[1] > 1.7) continue;
    const x = T.MathUtils.clamp(p.x, c.min[0], c.max[0]), z = T.MathUtils.clamp(p.z, c.min[2], c.max[2]), dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
    if (d >= r) continue;
    if (d > 1e-5) { p.x = x + dx / d * r; p.z = z + dz / d * r; }
    else { const s = [[p.x - c.min[0], -1, 0], [c.max[0] - p.x, 1, 0], [p.z - c.min[2], 0, -1], [c.max[2] - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; p.x += s[1] * (s[0] + r); p.z += s[2] * (s[0] + r); }
  }
}

// caminho em grade (busca em largura) para o inimigo contornar paredes
const CEL = .5; let livre = null, W, H;
function grade() {
  W = Math.ceil((limites.x1 - limites.x0) / CEL); H = Math.ceil((limites.z1 - limites.z0) / CEL); livre = new Uint8Array(W * H).fill(1);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = limites.x0 + (i + .5) * CEL, z = limites.z0 + (j + .5) * CEL;
    if (caixas.some(c => c.max[1] > .3 && c.min[1] < 1.7 && x > c.min[0] - .42 && x < c.max[0] + .42 && z > c.min[2] - .42 && z < c.max[2] + .42)) livre[j * W + i] = 0;
  }
}
function celula(p) {
  const I = Math.floor((p.x - limites.x0) / CEL), J = Math.floor((p.z - limites.z0) / CEL); let m = -1, md = 1e9;
  for (let j = J - 3; j <= J + 3; j++) for (let i = I - 3; i <= I + 3; i++) if (i >= 0 && j >= 0 && i < W && j < H && livre[j * W + i]) { const d = (i - I) ** 2 + (j - J) ** 2; if (d < md) { md = d; m = j * W + i; } }
  return m;
}
export function caminho(de, ate) {
  if (!livre) grade();
  const s = celula(ate), f = celula(de); if (s < 0 || f < 0) return [];
  const ant = new Int32Array(W * H).fill(-1), fila = [s]; ant[s] = s;   // de trás para frente
  for (let q = 0; q < fila.length && ant[f] < 0; q++) {
    const c = fila[q], i = c % W, j = c / W | 0;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const x = i + a, y = j + b, n = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H || !livre[n] || ant[n] >= 0) continue;
      if (a && b && !(livre[j * W + x] && livre[y * W + i])) continue;
      ant[n] = c; fila.push(n);
    }
  }
  if (ant[f] < 0) return [];
  const r = []; for (let c = f; c !== s;) { c = ant[c]; r.push(new T.Vector3(limites.x0 + (c % W + .5) * CEL, 0, limites.z0 + ((c / W | 0) + .5) * CEL)); }
  return r;
}
