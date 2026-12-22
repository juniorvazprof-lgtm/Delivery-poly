// Formas lisas feitas em código, usadas nas armas especiais.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { PI, sin, cos } = Math, V = (x, y, z) => new T.Vector3(x, y, z), cor = new T.Color();
export const LISO = {
  pano: new T.MeshStandardMaterial({ vertexColors: true, roughness: .82, envMapIntensity: 1.7 }),
  brilhante: new T.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .45 }),
  luzA: new T.MeshBasicMaterial({ vertexColors: true }), luzB: new T.MeshBasicMaterial({ vertexColors: true }),
};
export class Peca {
  constructor() { this.g = {}; }
  poe(mat, geo, c, m) { const g = geo.index ? geo.toNonIndexed() : geo; if (m) g.applyMatrix4(m); g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3); cor.set(c); for (let i = 0; i < n; i++) cor.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); (this.g[mat] ??= []).push(g); return this; }
  esf(c, x, y, z, r, { e = [1, 1, 1], rot = [0, 0, 0], mat = 'pano', n = 18, corte } = {}) { return this.poe(mat, corte ? new T.SphereGeometry(r, n, 12, 0, PI * 2, corte[0], corte[1]) : new T.SphereGeometry(r, n, Math.ceil(n * .7)), c, new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...rot)), V(...e))); }
  tubo(c, pts, r0, r1 = r0, { mat = 'pano', n = 12, seg = 16, ponta = true } = {}) { // tubo que afina ao longo de uma curva
    const k = new T.CatmullRomCurve3(pts.map(p => V(...p))), g = new T.TubeGeometry(k, seg, 1, n, false), P = g.attributes.position, C = V(); for (let i = 0; i <= seg; i++) { k.getPointAt(i / seg, C); const r = typeof r0 === 'function' ? r0(i / seg) : r0 + (r1 - r0) * i / seg; for (let j = 0; j <= n; j++) { const q = i * (n + 1) + j; P.setXYZ(q, C.x + (P.getX(q) - C.x) * r, C.y + (P.getY(q) - C.y) * r, C.z + (P.getZ(q) - C.z) * r); } } g.computeVertexNormals(); this.poe(mat, g, c);
    if (ponta) { const f = q => typeof r0 === 'function' ? r0(q) : r0 + (r1 - r0) * q; for (const [i, q] of [[0, 0], [pts.length - 1, 1]]) if (f(q) > .012) this.esf(c, ...pts[i], f(q), { mat, n: 10 }); } return this;
  }
  torno(c, pts, { x = 0, y = 0, z = 0, e = [1, 1, 1], rot = [0, 0, 0], mat = 'pano', n = 24 } = {}) { return this.poe(mat, new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n), c, new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...rot)), V(...e))); }
  anel(c, x, y, z, R, r, { e = [1, 1, 1], rot = [PI / 2, 0, 0], mat = 'pano', arco = PI * 2 } = {}) { return this.poe(mat, new T.TorusGeometry(R, r, 10, 28, arco), c, new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...rot)), V(...e))); }
  em(r, x = 0, y = 0, z = 0) { const n = new T.Group(); n.position.set(x, y, z); for (const k in this.g) { const m = new T.Mesh(mergeGeometries(this.g[k]), LISO[k]); m.castShadow = !k.startsWith('luz'); m.receiveShadow = k === 'pano'; n.add(m); } r.add(n); return n; }
}
