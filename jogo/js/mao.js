// Mãos com 25 ossos (generic-hand, WebXR Input Profiles, MIT) e relevo assado no Blender.
// Espaço da mão: o punho da arma é um eixo vertical na origem, os dedos saem para -Z e fecham para -X (mão direita).
import * as T from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { sombra } from './modelos.js';

const V = (x, y, z) => new T.Vector3(x, y, z), DEDOS = ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'], FAL = ['phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal'];
const POL = ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal'];
// cada dedo: [base, meio, ponta, abertura] em radianos; polegar: direção de cada falange; d: deslocamento da mão em relação ao punho da arma
export const POSES = {
  punho: { d: [.002, .014, .020], f: [[.80, 1.45, .75, 0], [.84, 1.45, .75, 0], [.88, 1.42, .75, -.05], [.95, 1.35, .7, -.12]], p: [[-.80, .55, -.28], [-.50, .12, -.86], [.10, -.08, -1]] },
  dedo: { d: [.002, .014, .020], f: [[.22, .42, .30, .10], [.84, 1.45, .75, 0], [.88, 1.42, .75, -.05], [.95, 1.35, .7, -.12]], p: [[-.80, .55, -.28], [-.50, .12, -.86], [.10, -.08, -1]] },
  gatilho: { d: [.002, .014, .020], f: [[.40, .78, .42, .08], [.84, 1.45, .75, 0], [.88, 1.42, .75, -.05], [.95, 1.35, .7, -.12]], p: [[-.80, .55, -.28], [-.50, .12, -.86], [.10, -.08, -1]] },
  cobrir: { d: [.014, -.006, .012], f: [[.62, 1.15, .55, .05], [.62, 1.2, .6, 0], [.66, 1.2, .6, -.05], [.75, 1.15, .6, -.12]], p: [[-.30, .72, -.62], [-.05, .30, -.95], [.12, .05, -1]] },
  apoio: { d: [.012, 0, .030], f: [[.42, .95, .55, .04], [.46, 1.0, .55, 0], [.52, 1.0, .55, -.05], [.62, .98, .55, -.12]], p: [[-.70, .62, -.35], [-.92, .25, -.30], [-.95, -.05, -.25]] },
  pegar: { d: [.010, .004, .024], f: [[.62, .85, .45, .06], [.62, .95, .5, 0], [.66, .95, .5, -.05], [.75, .95, .5, -.12]], p: [[-.80, .50, -.35], [-.70, .10, -.70], [-.35, -.05, -.93]] },
  lata: { d: [.012, 0, .038], f: [[.72, .78, .42, .06], [.74, .80, .44, 0], [.78, .80, .44, -.05], [.86, .78, .42, -.12]], p: [[-.75, .60, -.30], [-.62, .22, -.75], [-.20, .02, -.98]] },
  solta: { d: [.006, .008, .020], f: [[.25, .35, .22, .08], [.32, .42, .25, 0], [.38, .48, .28, -.06], [.45, .5, .3, -.14]], p: [[-.45, .72, -.52], [-.25, .55, -.80], [-.15, .35, -.92]] }
};
const COSTAS = V(.0375, -.008, .070);   // centro do pulso no modelo
let base = null;
export function prepararMaos(gltf) {
  base = gltf.scene; base.updateMatrixWorld(true); base.traverse(o => { if (o.isMesh) { o.material.roughness = 1; o.material.normalScale.set(1.15, 1.15); } });
  return ['luva', 'pele'].map(n => base.getObjectByName(n).material);
}
const eixoY = V(0, 1, 0), eixoX = V(1, 0, 0), filho = { 'thumb-metacarpal': 'thumb-phalanx-proximal', 'thumb-phalanx-proximal': 'thumb-phalanx-distal', 'thumb-phalanx-distal': 'thumb-tip' };
export class Mao {
  constructor(L) {
    this.L = L; this.g = new T.Group(); this.m = clone(base); this.m.scale.x = L; this.g.add(this.m); this.o = {}; this.m.traverse(o => { if (o.isBone) this.o[o.name] = o; }); sombra(this.m); this.pulso = V(0, 0, 0); this.alvo = {}; this.vestir(true); this.posar('punho', 1);
  }
  vestir(luva) { this.m.getObjectByName('luva').visible = luva; this.m.getObjectByName('pele').visible = !luva; this.m.getObjectByName('leve').visible = false; }
  // aproxima a pose pedida; gatilho 0 a 1 puxa o indicador
  posar(nome, k = 1, gatilho = 0) {
    const P = POSES[nome], o = this.o, q = new T.Quaternion(), r = new T.Quaternion(), pai = new T.Quaternion();
    this.m.position.lerp(V(P.d[0] * this.L, P.d[1], P.d[2]), k); this.pulso.copy(COSTAS); this.pulso.x *= this.L; this.pulso.add(this.m.position);
    DEDOS.forEach((d, i) => FAL.forEach((f, j) => { const a = P.f[i][j] + (i === 0 && gatilho ? gatilho * [.05, .34, .22][j] : 0); q.setFromAxisAngle(eixoY, a); if (!j) q.premultiply(r.setFromAxisAngle(eixoX, P.f[i][3])); o[`${d}-${f}`].quaternion.slerp(q, k); }));
    pai.identity(); POL.forEach((n, i) => { const rep = o[filho[n]].position, d = V(...P.p[i]).normalize(), de = rep.clone().normalize().applyQuaternion(pai), w = r.setFromUnitVectors(de, d).clone().multiply(pai); q.copy(pai).invert().multiply(w); o[n].quaternion.slerp(q, k); pai.copy(w); });
  }
}
// mão parada e leve (2,3 mil triângulos) para os inimigos: a pose vira geometria comum
const prontas = {};
export function maoFixa(L, pose, gatilho = 0) {
  const k = `${L}${pose}`; if (!prontas[k]) {
    const h = new Mao(L), v = new T.Vector3(), s = h.m.getObjectByName('leve'); h.posar(pose, 1, gatilho); h.g.updateMatrixWorld(true); s.skeleton.update();
    const g = s.geometry.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { s.getVertexPosition(i, v); v.applyMatrix4(s.matrixWorld); p.setXYZ(i, v.x, v.y, v.z); }
    g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); if (L < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const q = a[i]; a[i] = a[i + 1]; a[i + 1] = q; } }
    // normais lisas também na emenda da textura
    g.computeVertexNormals(); const n = g.attributes.normal, m = new Map(); for (let i = 0; i < p.count; i++) { const c = `${p.getX(i).toFixed(5)},${p.getY(i).toFixed(5)},${p.getZ(i).toFixed(5)}`, a = m.get(c) || []; a.push(i); m.set(c, a); }
    for (const a of m.values()) if (a.length > 1) { v.set(0, 0, 0); for (const i of a) { v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); } v.normalize(); for (const i of a) n.setXYZ(i, v.x, v.y, v.z); }
    prontas[k] = { g, pulso: h.pulso.clone(), mat: s.material };
  } return prontas[k];
}
