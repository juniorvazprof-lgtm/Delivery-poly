// Mortes: uma animação curta conforme onde a bala pegou, que entrega corpo e velocidade para a física.
// Quadro: [tempo, quadril [lado, altura, frente] em metros, ossos em graus [x frente, y giro, z lado], passo de cada pé [lado, frente], giro do corpo]
import * as T from 'three';
import { colidir, mapa } from './mundo.js';
import { Corpo, ik } from './corpo.js';

const RAD = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const QUEDAS = {
  // leva no peito, dá um passo atrás, as pernas falham e cai de costas
  tras: { solta: .3, fim: .66, q: [
    [.09, [0, -.03, -.09], { Spine: [-11], Chest: [-15], Neck: [8], Head: [18], UpperArm_L: [-28, 0, 14], UpperArm_R: [-22, 0, -14] }],
    [.34, [.03, -.15, -.34], { Spine: [-4], Chest: [-9], Head: [6], UpperArm_L: [-42, 0, 26], LowerArm_L: [-38], UpperArm_R: [-30, 0, -24], LowerArm_R: [-42] }, { L: [.03, -.42] }],
    [.66, [.05, -.54, -.60], { Spine: [16], Chest: [12], Head: [24], UpperArm_L: [-20, 0, 34], LowerArm_L: [-20], UpperArm_R: [-14, 0, -32], LowerArm_R: [-24] }, { L: [.03, -.42] }]] },
  // apaga em pé: joelhos no chão, tronco murcha e tomba
  joelhos: { solta: .32, fim: 1.05, tomba: .7, q: [
    [.10, [0, -.05, -.04], { Spine: [-6], Chest: [-8], Head: [10] }],
    [.46, [0, -.44, .30], { Spine: [2], Chest: [8], Head: [26], UpperArm_L: [4, 0, -14], UpperArm_R: [8, 0, 14], LowerArm_L: [-14], LowerArm_R: [-10] }],
    [.70, [.02, -.47, .33], { Spine: [12, 0, 4], Chest: [18, 0, 5], Neck: [10], Head: [34, 0, 8], UpperArm_L: [10, 0, -26], UpperArm_R: [12, 0, 26], LowerArm_L: [-8], LowerArm_R: [-6] }],
    [1.05, [.07, -.49, .40], { Spine: [27, 0, 10], Chest: [24, 0, 10], Neck: [12], Head: [36, 0, 12], UpperArm_L: [16, 0, -30], UpperArm_R: [20, 0, 28] }]] },
  // tiro na barriga: dobra, cambaleia segurando o ferimento, ajoelha e desaba de lado
  barriga: { solta: .22, fim: 1.6, tomba: .9, mao: [.16, 1.7], q: [
    [.12, [0, -.07, -.10], { Spine: [22], Chest: [20], Head: [-10] }],
    [.45, [.06, -.14, -.26], { Spine: [31, 0, 4], Chest: [24], Head: [4] }, { L: [.03, -.30] }],
    [.80, [.12, -.20, -.36], { Spine: [36, 0, -3], Chest: [26], Head: [16] }, { L: [.03, -.30], R: [.02, -.28] }],
    [1.20, [.10, -.47, -.04], { Spine: [38, 0, 6], Chest: [28, 0, 4], Head: [26] }, { L: [.03, -.30], R: [.02, -.28] }],
    [1.60, [.20, -.51, .00], { Spine: [44, 0, 18], Chest: [30, 0, 14], Head: [30, 0, 10] }, { L: [.03, -.30], R: [.02, -.28] }]] },
  // pega no ombro ou no braço: o corpo roda e cai de lado
  giro: { solta: .16, fim: .72, q: [
    [.09, [0, -.03, -.05], { Spine: [-5, 20], Chest: [-7, 28], Head: [8, -16], UpperArm_L: [10, 0, 30] }, {}, 8],
    [.40, [.10, -.20, -.14], { Spine: [6, 16, 8], Chest: [6, 18, 8], Head: [10, -8], UpperArm_L: [-20, 0, 44], LowerArm_L: [-30], UpperArm_R: [-30, 0, -30], LowerArm_R: [-46] }, { L: [-.02, -.26] }, 62],
    [.72, [.20, -.55, -.16], { Spine: [22, 6, 16], Chest: [16, 6, 14], Head: [18, 0, 8], UpperArm_L: [-34, 0, 30], LowerArm_L: [-24], UpperArm_R: [-20, 0, -36], LowerArm_R: [-30] }, { L: [-.02, -.26] }, 104]] },
  // pelas costas: o peito é jogado para a frente, um passo e cai de bruços
  frente: { solta: .24, fim: .60, q: [
    [.09, [0, -.02, .09], { Spine: [-13], Chest: [-17], Neck: [-8], Head: [-16], UpperArm_L: [26, 0, 18], UpperArm_R: [26, 0, -18] }],
    [.34, [0, -.20, .42], { Spine: [16], Chest: [12], Head: [-4], UpperArm_L: [-46, 0, 16], LowerArm_L: [-34], UpperArm_R: [-38, 0, -16], LowerArm_R: [-38] }, { R: [0, .44] }],
    [.60, [0, -.50, .72], { Spine: [40], Chest: [22], Head: [-8], UpperArm_L: [-70, 0, 16], LowerArm_L: [-30], UpperArm_R: [-62, 0, -18], LowerArm_R: [-34] }, { R: [0, .44] }]] },
  // perna cede e o peso vai para aquele lado
  perna: { solta: .3, fim: .52, tomba: 1.1, deLado: true, q: [
    [.10, [.05, -.13, .02], { Spine: [12, 0, -10], Chest: [6, 0, -6], Head: [-6, 0, 10] }],
    [.52, [.26, -.46, -.04], { Spine: [6, 0, -12], Chest: [4, 0, -10], Head: [4, 0, 8], UpperArm_L: [-30, 0, 48], LowerArm_L: [-20], UpperArm_R: [-26, 0, -20], LowerArm_R: [-40] }]] },
  // cabeça: desliga na hora
  cabeca: { solta: .02, fim: .05, mole: true, q: [[.05, [0, -.03, 0], { Head: [-16], Neck: [-10], Spine: [-3] }]] }
};
const TODOS = ['Spine', 'Chest', 'Neck', 'Head', 'UpperArm_L', 'LowerArm_L', 'UpperArm_R', 'LowerArm_R'];

export const tipos = Object.keys(QUEDAS);
export function escolher({ cabeca, zona, costas, vel, dano }) {
  const s = a => a[Math.random() * a.length | 0]; if (cabeca) return 'cabeca'; if (zona === 'perna') return 'perna'; if (costas || vel > 2.2) return 'frente';
  if (zona === 'braco') return 'giro'; if (dano > 50) return 'tras'; if (zona === 'barriga') return s(['barriga', 'barriga', 'joelhos']); return s(['tras', 'tras', 'joelhos', 'giro', 'barriga']);
}
export class Queda {
  // i: inimigo; lado: 1 esquerda do soldado, -1 direita
  constructor(i, tipo, dir, lado, forca) {
    this.i = i; this.d = QUEDAS[tipo]; this.tipo = tipo; this.dir = dir.clone(); this.lado = lado; this.forca = forca; this.t = 0; this.ritmo = .88 + Math.random() * .28; this.amp = .85 + Math.random() * .3; this.yaw = i.giro; this.y = i.giro;
    const o = i.ossos; i.g.updateMatrixWorld(true); this.h0 = o.Hips.position.clone(); this.h = this.h0.clone(); this.base = i.pos.clone(); this.hq = o.Hips.quaternion.clone(); this.q = Object.fromEntries(TODOS.map(n => [n, o[n].quaternion.clone()])); this.zero = Object.fromEntries(TODOS.map(n => [n, o[n].quaternion.clone()]));
    this.pe = ['L', 'R'].map(s => o['Foot_' + s].getWorldPosition(V())); this.pe0 = this.pe.map(p => p.clone()); this.pq = ['L', 'R'].map(s => o['Foot_' + s].getWorldQuaternion(new T.Quaternion())); this.antes = Corpo.pontos(o); this.dtA = 1 / 60; this.largou = false;
    o.Chest.attach(i.arma.g); this.mao = 0;
  }
  // devolve o corpo físico quando a animação termina
  passo(dt) {
    const { i, d } = this, o = i.ossos, s = this.lado; this.t += dt * this.ritmo; const t = this.t, K = d.q; let n = 0; while (n < K.length - 1 && t > K[n][0]) n++;
    const B = K[n], A = n ? K[n - 1] : [0, [0, 0, 0], null, {}, 0], k = T.MathUtils.clamp((t - A[0]) / (B[0] - A[0]), 0, 1), mola = 1 - Math.exp(-dt * 17), mix = (a, b) => a + (b - a) * k;
    const nome = m => s > 0 ? m : m.replace(/_[LR]$/, x => x === '_L' ? '_R' : '_L'), abre = (z, m) => (m === 'UpperArm_L' && z > 0) || (m === 'UpperArm_R' && z < 0) ? z * .4 : z,
      eu = (r, m) => new T.Quaternion().setFromEuler(new T.Euler((r[0] || 0) * RAD * this.amp, (r[1] || 0) * s * RAD, abre(r[2] || 0, m) * s * RAD));
    for (const m of TODOS) { const a = nome(m), alvoB = B[2][m] ? eu(B[2][m], m) : A[2]?.[m] ? eu(A[2][m], m) : this.zero[a], alvoA = A[2] ? (A[2][m] ? eu(A[2][m], m) : this.zero[a]) : this.zero[a]; this.q[a].slerp(alvoA.clone().slerp(alvoB, k), mola); o[a].quaternion.copy(this.q[a]); }
    this.y += (this.yaw + mix(A[4] || 0, B[4] || 0) * s * RAD - this.y) * mola; i.giro = this.y; i.g.rotation.y = this.y;
    // o quadril desce; se bater na parede, a física assume antes
    const f = V(Math.sin(this.yaw), 0, Math.cos(this.yaw)), l = V(f.z, 0, -f.x), q = [0, 1, 2].map(c => mix(A[1][c], B[1][c]) * (c === 1 ? 1 : this.amp));
    const alvo = this.base.clone().addScaledVector(l, q[0] * s).addScaledVector(f, q[2]), livre = alvo.clone(); colidir(livre, .24); const parede = livre.distanceTo(alvo) > .04;
    i.pos.lerp(livre, mola); i.g.position.copy(i.pos); this.h.y += (this.h0.y + q[1] - this.h.y) * mola; o.Hips.position.copy(this.h); o.Hips.quaternion.slerp(new T.Quaternion(), mola); i.g.updateMatrixWorld(true);
    // pés no chão, com os passos do tropeço
    ['L', 'R'].forEach((c, z) => { const m = s > 0 ? c : c === 'L' ? 'R' : 'L', a = A[3]?.[m] || [0, 0], b = B[3]?.[m] || [0, 0], alvo = this.pe0[z].clone().addScaledVector(l, mix(a[0], b[0]) * s).addScaledVector(f, mix(a[1], b[1])); alvo.y += mapa.chao(alvo.x, alvo.z, this.base.y) - mapa.chao(this.pe0[z].x, this.pe0[z].z, this.base.y); if (a[1] !== b[1]) alvo.y += Math.sin(k * Math.PI) * .07; this.pe[z].lerp(alvo, Math.min(1, mola * 1.5));
      ik(o['UpperLeg_' + c], o['LowerLeg_' + c], o['Foot_' + c], this.pe[z], f.clone().addScaledVector(l, c === 'L' ? .3 : -.3)); const p = o['Foot_' + c], desce = T.MathUtils.clamp(-q[1] * 1.6, 0, .9); p.quaternion.slerp(p.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(new T.Quaternion().setFromAxisAngle(l, desce).multiply(this.pq[z])), mola); });
    i.g.updateMatrixWorld(true);
    if (!this.largou && t > d.solta) { this.largou = true; i.largar(this.dir); }
    if (!this.largou) i.segurar(); else if (d.mao) { this.mao += (1 - this.mao) * (1 - Math.exp(-dt * 11)); ['L', 'R'].forEach((c, z) => ik(o['UpperArm_' + c], o['LowerArm_' + c], o['Hand_' + c], o.Spine.localToWorld(V(z ? -.05 : .06, z ? .03 : -.03, .235)), V(z ? -1 : 1, -.5, 0).transformDirection(i.g.matrixWorld), this.mao)); }
    const agora = Corpo.pontos(o);
    if (t >= d.fim || parede) { if (!this.largou) i.largar(this.dir); const emp = d.deLado ? l.clone().multiplyScalar(s) : d.tomba ? f.clone().multiplyScalar(d.tomba).addScaledVector(l, s * .5 * Math.random()) : this.dir; return new Corpo(o, i.g, { antes: this.antes, dt: this.dtA, dir: emp, forca: d.deLado ? d.tomba : d.tomba ? 1 : this.forca * (d.mole ? .32 : this.tipo === 'tras' ? .8 : .45), cabeca: d.mole, musculo: d.mole ? .15 : 1 }); }
    this.antes = agora; this.dtA = dt; return null;
  }
}
