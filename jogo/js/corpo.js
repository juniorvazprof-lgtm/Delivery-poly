// Ossos do soldado: braços e pernas por geometria (ik) e queda por física (Corpo).
// No modelo, todo osso em repouso tem rotação zero; a posição do filho dá a direção do membro.
import * as T from 'three';
import { caixas, mapa } from './mundo.js';

const Q = () => new T.Quaternion(), P = o => o.getWorldPosition(new T.Vector3());
// gira o osso para apontar para dir, partindo da rotação de quem o segura
function apontar(osso, filho, qPai, dir, peso = 1) {
  const r = filho.userData.p0.clone().normalize().applyQuaternion(qPai), q = Q().setFromUnitVectors(r, dir).multiply(qPai), local = qPai.clone().invert().multiply(q);
  peso >= 1 ? osso.quaternion.copy(local) : osso.quaternion.slerp(local, peso); return qPai.clone().multiply(osso.quaternion);
}
const rot = o => Q().setFromRotationMatrix(o.matrixWorld);
export function ik(a, b, c, alvo, dobra, peso = 1) {
  a.parent.updateWorldMatrix(true, false); a.updateMatrix(); const o = a.position.clone().applyMatrix4(a.parent.matrixWorld), l1 = b.userData.p0.length(), l2 = c.userData.p0.length(), d = alvo.clone().sub(o), D = Math.min(d.length(), (l1 + l2) * .998), dir = d.normalize();
  const x = (l1 * l1 + D * D - l2 * l2) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), n = dobra.clone().addScaledVector(dir, -dobra.dot(dir)).normalize(), meio = dir.clone().multiplyScalar(x).addScaledVector(n, h);
  const fim = dir.clone().multiplyScalar(D).sub(meio).normalize(), q = apontar(a, b, rot(a.parent), meio.normalize(), peso); apontar(b, c, q, fim, peso); a.updateMatrixWorld(true);
}

const NOMES = ['Hips', 'Neck', 'Head', 'UpperArm_L', 'LowerArm_L', 'Hand_L', 'UpperArm_R', 'LowerArm_R', 'Hand_R', 'UpperLeg_L', 'LowerLeg_L', 'Foot_L', 'UpperLeg_R', 'LowerLeg_R', 'Foot_R'];
const RAIO = [.12, .1, .11, .08, .05, .05, .08, .05, .05, .1, .07, .06, .1, .07, .06];
const TRONCO = [0, 1, 3, 6, 9, 12], MIN = [[2, 0, .52], [2, 3, .19], [2, 6, .19], [9, 11, .4], [12, 14, .4], [3, 5, .24], [6, 8, .24], [11, 14, .17], [10, 13, .15], [5, 0, .19], [8, 0, .19], [4, 1, .22], [7, 1, .22], [5, 1, .2], [8, 1, .2], [10, 1, .42], [13, 1, .42]];
const OSSOS = ['Hips', 'Spine', 'Chest', 'Neck', 'Head', 'UpperArm_L', 'LowerArm_L', 'UpperArm_R', 'LowerArm_R', 'UpperLeg_L', 'LowerLeg_L', 'UpperLeg_R', 'LowerLeg_R'];
export class Corpo {
  // pontos do esqueleto no mundo; a cabeça usa o centro do crânio, não a base
  static pontos(o) { const p = NOMES.map(n => P(o[n])); p[2].addScaledVector(new T.Vector3(0, 1, 0).applyQuaternion(o.Head.getWorldQuaternion(Q())), .1); return p; }
  // antes: pontos do quadro anterior e o tempo entre os dois, para a física herdar a velocidade da animação
  constructor(o, g, { antes, dt, dir, forca = 1, cabeca, musculo = 1 }) {
    this.o = o; this.g = g; this.t = 0; this.musculo = musculo; this.p = Corpo.pontos(o); const v = new T.Vector3(dir.x, 0, dir.z).normalize(), lado = (Math.random() - .5) * .8, u = new T.Vector3();
    this.a = this.p.map((p, i) => { u.copy(p).sub(antes ? antes[i] : p).divideScalar(dt || 1).clampLength(0, 5); const f = forca * (i === 2 ? (cabeca ? 2.6 : .5) : i === 1 || i === 3 || i === 6 ? 1.2 : i >= 10 && i !== 12 ? .1 : .6); u.addScaledVector(v, f); u.x += v.z * lado * f; u.z -= v.x * lado * f; return p.clone().addScaledVector(u, -1 / 60); });
    this.l = []; const liga = (i, j) => this.l.push([i, j, this.p[i].distanceTo(this.p[j])]); for (const i of TRONCO) for (const j of TRONCO) if (i < j) liga(i, j); liga(1, 2); for (const [i, j] of [[3, 4], [4, 5], [6, 7], [7, 8], [9, 10], [10, 11], [12, 13], [13, 14]]) liga(i, j);
    // tensão muscular: segura a forma do corpo por um instante e depois solta
    this.m = [[3, 5], [6, 8], [9, 11], [12, 14], [2, 0], [1, 10], [1, 13], [5, 0], [8, 0], [11, 14]].map(([i, j]) => [i, j, this.p[i].distanceTo(this.p[j])]);
    this.q0 = Object.fromEntries(OSSOS.map(n => [n, o[n].quaternion.clone()]));
  }
  passo(dt) {
    if ((this.t += dt) > 5) return; const tensao = this.musculo * .16 * Math.exp(-this.t * 3.5); const p = this.p, n = Math.max(1, Math.round(dt * 60)), d = new T.Vector3();
    for (let k = 0; k < n; k++) {
      p.forEach((q, i) => { const a = this.a[i], y = q.y; d.copy(q).sub(a).multiplyScalar(.99); a.copy(q); q.add(d); q.y -= 9.8 / 3600; });
      for (let r = 0; r < 14; r++) {
        for (const [i, j, L] of this.l) { d.copy(p[j]).sub(p[i]); const m = d.length() || 1e-4; d.multiplyScalar((m - L) / m * .5); p[i].add(d); p[j].sub(d); }
        if (tensao > .004) for (const [i, j, L] of this.m) { d.copy(p[j]).sub(p[i]); const m = d.length() || 1e-4; d.multiplyScalar((m - L) / m * .5 * tensao); p[i].add(d); p[j].sub(d); }
        for (const [i, j, L] of MIN) { d.copy(p[j]).sub(p[i]); const m = d.length() || 1e-4; if (m >= L) continue; d.multiplyScalar((m - L) / m * .5); p[i].add(d); p[j].sub(d); }
        p.forEach((q, i) => this.bater(q, this.a[i], RAIO[i]));
      }
    }
    this.mostrar();
  }
  bater(q, a, r) {
    const g = mapa.chao(q.x, q.z, this.g.position.y); if (q.y < g + r) { q.y = g + r; a.x += (q.x - a.x) * .12; a.z += (q.z - a.z) * .12; }
    for (const c of caixas) {
      if (c.mat === 'chao') continue;
      const e = [q.x - c.min[0] + r, c.max[0] + r - q.x, q.y - c.min[1] + r, c.max[1] + r - q.y, q.z - c.min[2] + r, c.max[2] + r - q.z]; let i = 0; for (let k = 0; k < 6; k++) { if (e[k] <= 0) { i = -1; break; } if (e[k] < e[i]) i = k; }
      if (i < 0 || (i === 2 && c.min[1] < g + .1)) continue; const x = 'xyz'[i >> 1]; q[x] += i % 2 ? e[i] : -e[i];
    }
  }
  mostrar() {
    const o = this.o, p = this.p, base = (e, d, cima) => { const x = e.clone().sub(d).normalize(), y = cima.clone().addScaledVector(x, -cima.dot(x)).normalize(); return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, new T.Vector3().crossVectors(x, y))); }, sobe = p[1].clone().sub(p[0]).normalize();
    const qh = base(p[9], p[12], sobe), qc = base(p[3], p[6], sobe), pai = o.Hips.parent, qp = pai.getWorldQuaternion(Q());
    o.Hips.position.copy(pai.worldToLocal(p[0].clone())); o.Hips.quaternion.copy(qp.invert().multiply(qh)); const qs = qh.clone().slerp(qc, .5); o.Spine.quaternion.copy(qh.clone().invert().multiply(qs)); o.Chest.quaternion.copy(qs.clone().invert().multiply(qc));
    o.Neck.quaternion.identity(); const qk = Q().setFromUnitVectors(new T.Vector3(0, 1, 0).applyQuaternion(qc), p[2].clone().sub(p[1]).normalize()).multiply(qc); o.Head.quaternion.copy(qc.clone().invert().multiply(qk));
    for (const [a, b, c, i, q] of [['UpperArm_L', 'LowerArm_L', 'Hand_L', 3, qc], ['UpperArm_R', 'LowerArm_R', 'Hand_R', 6, qc], ['UpperLeg_L', 'LowerLeg_L', 'Foot_L', 9, qh], ['UpperLeg_R', 'LowerLeg_R', 'Foot_R', 12, qh]]) { const q1 = apontar(o[a], o[b], q, p[i + 1].clone().sub(p[i]).normalize()); apontar(o[b], o[c], q1, p[i + 2].clone().sub(p[i + 1]).normalize()); }
    // costura a pose da animação com a da física
    if (this.t < .25) { const k = this.t / .25; for (const n of OSSOS) { const q = this.q0[n].clone().slerp(o[n].quaternion, k); o[n].quaternion.copy(q); } }
  }
}
