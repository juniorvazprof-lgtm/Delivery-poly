// Tropeço de quem leva tiro e continua de pé: o corpo é um pêndulo em cima dos pés. O tiro inclina, o susto atrasa a reação e as pernas correm atrás para não cair.
import * as T from 'three';
const { clamp } = T.MathUtils, EMPURRA = { cabeca: .8, peito: 1, barriga: 1, braco: .75, perna: .85 };
export class Tropeco {
  constructor() { this.inc = new T.Vector3(); this.w = new T.Vector3(); this.v = new T.Vector3(); this.zera(); }
  zera() { this.inc.set(0, 0, 0); this.w.set(0, 0, 0); this.v.set(0, 0, 0); this.t = 0; this.torce = 0; this.dobra = 0; this.on = false; }
  // dir: para onde a bala ia; dano: já contado o lugar do acerto; lado: 1 esquerda, -1 direita
  levou(dir, dano, zona, lado, vel) {
    const f = (EMPURRA[zona] || .8) * clamp(.75 + dano / 55, .8, 1.65), l = Math.hypot(dir.x, dir.z) || 1, a = (Math.random() - .5) * 1.1, x = dir.x / l, z = dir.z / l, c = Math.cos(a), s = Math.sin(a);
    if (!this.on) { this.v.copy(vel).setY(0).multiplyScalar(.55); this.t = 0; } this.on = true; this.atraso = .11;
    this.w.x += (x * c - z * s) * f; this.w.z += (x * s + z * c) * f; if (zona === 'perna') { this.w.addScaledVector(vel, .16); this.dobra = Math.max(this.dobra, .55 + Math.random() * .45); }   // perna atingida em corrida: o corpo segue sem ela
    this.w.clampLength(0, 1.9); this.torce = clamp(this.torce + lado * (zona === 'braco' ? .75 : zona === 'perna' ? .2 : .4) * f, -1, 1);
  }
  // devolve quanto o corpo ainda está desequilibrado: 0 firme, 1 sem controle nenhum
  passo(dt) {
    this.torce *= Math.exp(-dt * 4.2); this.dobra *= Math.exp(-dt * 2.6); if (!this.on) return 0; this.t += dt; this.atraso -= dt; const k = this.atraso > 0 ? .15 : 1;
    for (const e of ['x', 'z']) { const a = clamp((this.inc[e] * 22 + this.w[e] * 6.2) * k, -9, 9); this.w[e] += (this.inc[e] * 10 - a) * dt; this.inc[e] += this.w[e] * dt; this.v[e] += a * dt; }
    this.inc.clampLength(0, .42); this.v.multiplyScalar(Math.exp(-dt * 2.7)).clampLength(0, 2.3); const d = this.inc.length() * 4 + this.w.length() * .5 + this.v.length() * .45;
    if ((this.t > .45 && d < .3) || this.t > 1.5) this.on = false; return clamp(d, 0, 1);
  }
  // bateu em parede ou móvel: apoia nela em vez de insistir
  bateu(real, dt) { for (const e of ['x', 'z']) if (Math.abs(real[e]) < Math.abs(this.v[e] * dt) * .5) { this.v[e] *= .3; this.w[e] *= .5; } }
}
