// Decodifica os modelos e oferece ferramentas para montar e fundir malhas low poly.
import * as T from 'three';
import { INDICE, DADOS } from './modelos-dados.js';

const bin = Uint8Array.from(atob(DADOS), c => c.charCodeAt(0)).buffer;
const LIN = new Float32Array(256).map((_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
export const MAT = {
  base: new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .86 }),
  heroi: new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .88, envMapIntensity: 1.6 }), // destaca Faísca do cenário
  polido: new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .24, metalness: .35, envMapIntensity: 1.6 }),
  gelo: new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .16, metalness: .05 }),
  brilho: new T.MeshBasicMaterial({ vertexColors: true, color: new T.Color(1.9, 1.75, 1.6) }), // acima de 1: é o que o clarão pega
  dor: new T.MeshBasicMaterial({ color: 0xffffff }),
};
// Um pouco da própria cor somada à luz: rosto e figurino continuam legíveis na floresta fria e no castelo escuro.
for (const m of [MAT.heroi, MAT.polido]) m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .2;'); };
const guarda = {};
export function pecas(nome) {
  return guarda[nome] ??= INDICE[nome].map(p => ({
    n: p.n, t: p.t, m: p.m.map(([b, nv, ni, a, c, i]) => {
      const q = new Int16Array(bin, a, nv * 3), k = new Uint8Array(bin, c, nv * 3), pos = new Float32Array(nv * 3), cor = new Float32Array(nv * 3);
      for (let v = 0; v < nv * 3; v++) { pos[v] = q[v] * p.e; cor[v] = LIN[k[v]]; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(cor, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin, i, ni), 1)); g.computeVertexNormals(); g.computeBoundingSphere();
      g.userData.fixa = 1; // vem do cache de peças: vale a sessão inteira, não só a fase
      return { b, g };
    }),
  }));
}
// Personagem articulado: um nó por membro.
export function boneco(nome, sombra = true) {
  const r = new T.Group(); r.partes = {}; r.malhas = [];
  for (const p of pecas(nome)) {
    const n = new T.Group(); n.position.set(...p.t); r.add(n); r.partes[p.n] = n;
    for (const { b, g } of p.m) { const m = new T.Mesh(g, b ? MAT.brilho : MAT.base); m.castShadow = m.receiveShadow = sombra && !b; m.userData.mat = m.material; n.add(m); r.malhas.push(m); }
  }
  return r;
}
// Acumulador de formas: vira uma malha só (mais uma de brilho).
const _c = new T.Color(), _v = new T.Vector3(), _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler();
export class Forma {
  constructor() { this.p = [[], []]; this.c = [[], []]; }
  tri(b, pts, cor, var_ = 0) { _c.set(cor); const k = var_ ? 1 + (Math.random() - .5) * var_ : 1; for (const v of pts) { this.p[b].push(v[0], v[1], v[2]); this.c[b].push(_c.r * k, _c.g * k, _c.b * k); } }
  quad(b, a, c, d, e, cor, v) { this.tri(b, [a, c, d, a, d, e], cor, v); }
  caixa(cor, x, y, z, w, h, d, { topo = [1, 1], ry = 0, rx = 0, rz = 0, b = 0, v = .06, semBaixo = false, dir } = {}) {
    _m.compose(_v.set(x, y, z), dir ? _q.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(...dir).normalize()) : _q.setFromEuler(_e.set(rx, ry, rz)), new T.Vector3(1, 1, 1));
    const V = []; for (const sy of [-1, 1]) for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const t = sy > 0 ? topo : [1, 1]; const u = new T.Vector3(sx * w / 2 * t[0], sy * h / 2, sz * d / 2 * t[1]).applyMatrix4(_m); V.push([u.x, u.y, u.z]); }
    const F = [[4, 7, 6, 5], [3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]]; if (!semBaixo) F.push([0, 1, 2, 3]);
    for (const f of F) this.quad(b, ...f.map(i => V[i]), cor, v);
    return this;
  }
  // tronco de cone vertical (ou girado) com n lados
  cone(cor, x, y, z, r0, r1, h, n = 7, { ex = 1, ez = 1, rx = 0, rz = 0, ry = 0, b = 0, v = .08, giro = 0 } = {}) {
    _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new T.Vector3(ex, 1, ez));
    const A = [], B = []; for (let i = 0; i < n; i++) { const a = giro + i / n * Math.PI * 2; for (const [L, r, yy] of [[A, r0, -h / 2], [B, r1, h / 2]]) { const u = new T.Vector3(Math.sin(a) * r, yy, Math.cos(a) * r).applyMatrix4(_m); L.push([u.x, u.y, u.z]); } }
    const ca = new T.Vector3(0, -h / 2, 0).applyMatrix4(_m).toArray(), cb = new T.Vector3(0, h / 2, 0).applyMatrix4(_m).toArray();
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.quad(b, A[i], A[j], B[j], B[i], cor, v); if (r1 > .01) this.tri(b, [B[i], B[j], cb], cor, v); if (r0 > .01) this.tri(b, [A[j], A[i], ca], cor, v); }
    return this;
  }
  bola(cor, x, y, z, r, { ex = 1, ey = 1, ez = 1, sub = 1, b = 0, v = .06 } = {}) {
    const g = new T.IcosahedronGeometry(r, sub), a = g.attributes.position; for (let i = 0; i < a.count; i += 3) this.tri(b, [0, 1, 2].map(k => [a.getX(i + k) * ex + x, a.getY(i + k) * ey + y, a.getZ(i + k) * ez + z]), cor, v); return this;
  }
  modelo(nome, x, y, z, e = 1, ry = 0) {
    _m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), new T.Vector3(e, e, e)); const M = _m.clone(), u = new T.Vector3();
    for (const p of pecas(nome)) for (const { b, g } of p.m) { const P = g.attributes.position, C = g.attributes.color, I = g.index; for (let i = 0; i < I.count; i++) { const k = I.getX(i); u.fromBufferAttribute(P, k); u.x += p.t[0]; u.y += p.t[1]; u.z += p.t[2]; u.applyMatrix4(M); this.p[b].push(u.x, u.y, u.z); this.c[b].push(C.getX(k), C.getY(k), C.getZ(k)); } }
    return this;
  }
  // laje de cantos chanfrados; d0 e d1 alargam a base e o topo
  placa(cor, w, l, c, y0, y1, { d0 = 0, d1 = 0, b = 0, v = .05, x = 0, z = 0 } = {}) {
    const A = (d, y) => { const X = w / 2 + d, Z = l / 2 + d, k = Math.max(.02, c + d * .4); return [[-X + k, y, Z], [X - k, y, Z], [X, y, Z - k], [X, y, -Z + k], [X - k, y, -Z], [-X + k, y, -Z], [-X, y, -Z + k], [-X, y, Z - k]].map(p => [p[0] + x, y, p[2] + z]); }, B = A(d0, y0), U = A(d1, y1);
    for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; this.quad(b, B[i], B[j], U[j], U[i], cor, v); if (i > 0 && i < 7) { this.tri(b, [U[0], U[i], U[i + 1]], cor); this.tri(b, [B[0], B[i + 1], B[i]], cor); } } return this;
  }
  // copia outra forma com posição, escala e giro
  junta(f, x, y, z, e = 1, ry = 0) { const k = Math.cos(ry) * e, s = Math.sin(ry) * e; for (const b of [0, 1]) { const P = f.p[b]; for (let i = 0; i < P.length; i += 3) this.p[b].push(P[i] * k + P[i + 2] * s + x, P[i + 1] * e + y, -P[i] * s + P[i + 2] * k + z); for (const c of f.c[b]) this.c[b].push(c); } return this; }
  geo(b = 0) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p[b], 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c[b], 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
  malha({ sombra = true, recebe = true, mat = MAT.base } = {}) {
    const r = new T.Group();
    if (this.p[0].length) { const m = new T.Mesh(this.geo(0), mat); m.castShadow = sombra; m.receiveShadow = recebe; r.add(m); }
    if (this.p[1].length) r.add(new T.Mesh(this.geo(1), MAT.brilho));
    return r;
  }
}
