// Fisica do quadricoptero: atitude por quaternio, empuxo no eixo do corpo, arrasto, bateria.
import * as T from '../vendor/three.js';
import { clamp, altura, piso } from './mundo.js';
import { pref } from './config.js';
const G = 9.81, X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
export const TIPOS = {
  vespa: { nome: 'Vespa', desc: 'Rápido. Explode no impacto.', tw: 3.4, vmax: 30, arrasto: .0105, giro: 1, bateria: 240, carga: 'impacto' },
  gaviao: { nome: 'Gavião', desc: 'Pesado. Solta quatro cargas de cima.', tw: 2.7, vmax: 21, arrasto: .017, giro: .75, bateria: 330, carga: 'bombas' },
  falcao: { nome: 'Falcão', desc: 'Interceptador. Explode perto do alvo no ar.', tw: 4.6, vmax: 46, arrasto: .0062, giro: 1.15, bateria: 260, carga: 'proximidade' },
};
export class Drone {
  constructor(tipo) { this.tipo = tipo; this.d = TIPOS[tipo]; this.p = new T.Vector3(); this.v = new T.Vector3(); this.q = new T.Quaternion(); this.w = new T.Vector3(); this.empuxo = 0; this.bat = 1; this.vida = 100; this.t = 0; this.rumo = 0; this.pousado = true; this.bombas = this.d.carga === 'bombas' ? 4 : 0; this.cima = new T.Vector3(0, 1, 0); this.fr = new T.Vector3(); this.qd = new T.Quaternion(); this.qe = new T.Quaternion(); }
  nasce(p, rumo, vel = 0) { this.p.copy(p); this.rumo = rumo; this.q.setFromAxisAngle(Y, rumo); this.pousado = !vel; this.v.set(-Math.sin(rumo) * vel, 0, -Math.cos(rumo) * vel); this.w.set(0, 0, 0); this.empuxo = vel ? G : 0; }
  // m: {x,y} manche esquerdo (guinada, acelerador) e {u,v} direito (rolagem, arfagem), de -1 a 1
  passo(dt, m, vento) {
    const d = this.d, Tm = d.tw * G * (this.bat > .02 ? .86 + .14 * this.bat : .25), s = pref.sens * d.giro; let alvo, wd = this.wd ||= new T.Vector3(); this.cima.set(0, 1, 0).applyQuaternion(this.q); this.t += dt;
    if (pref.modo === 'acro') { const r = k => Math.sign(k) * (Math.abs(k) * .45 + Math.abs(k) ** 3 * .55) * 11.5 * s; wd.set(-r(m.v), -r(m.x) * .7, -r(m.u)); alvo = this.acel(m.y, Tm); }
    else {
      const sn = Math.sin(this.rumo), cs = Math.cos(this.rumo); let ar, ro; this.rumo -= m.x * Math.abs(m.x) ** .4 * 2.3 * s * dt;
      if (pref.modo === 'assistido') {
        const vf = -this.v.x * sn - this.v.z * cs, vl = this.v.x * cs - this.v.z * sn, vm = d.vmax, k = vm > 40 ? 1.25 : 1.1; ar = clamp(k * (m.v * vm - vf), -10, 15); ro = clamp(1.5 * (m.u * vm * .55 - vl), -10, 10); ar = Math.atan(ar / G); ro = Math.atan(ro / G);
        const vy = m.y > 0 ? m.y * 11 : m.y * (d.vmax * .7); alvo = clamp((G + 4 * (vy - this.v.y)) / Math.max(.35, this.cima.y), m.y < -.02 ? 0 : G * .85 * Math.min(1, Math.hypot(m.u, m.v) * 1.4), Tm); if (this.pousado && m.y < .15 && Math.hypot(m.u, m.v) < .3) alvo = 0;
      } else { ar = m.v * .98; ro = m.u * .98; alvo = this.acel(m.y, Tm); }
      const qd = this.qd.setFromAxisAngle(Y, this.rumo).multiply(this.qe.setFromAxisAngle(X, -ar)).multiply(this.qe.setFromAxisAngle(Z, -ro)), e = this.qe.copy(this.q).invert().multiply(qd); if (e.w < 0) e.set(-e.x, -e.y, -e.z, -e.w); wd.set(e.x, e.y, e.z).multiplyScalar(2 * 8.5); wd.clampLength(0, 9);
    }
    const a = 1 - Math.exp(-dt / .045); this.w.lerp(wd, a); this.empuxo += (alvo - this.empuxo) * (1 - Math.exp(-dt / .06));
    if (this.pousado) { if (this.empuxo * this.cima.y > G * 1.02) this.pousado = false; else { this.w.set(0, 0, 0); this.v.set(0, 0, 0); if (pref.modo === 'acro') return; this.q.setFromAxisAngle(Y, this.rumo); return; } }
    const an = this.w.length() * dt; if (an > 1e-7) this.q.multiply(this.qe.setFromAxisAngle(this.fr.copy(this.w).normalize(), an)).normalize();
    const vx = this.v.x - vento.x, vy = this.v.y, vz = this.v.z - vento.z, vv = Math.hypot(vx, vy, vz), k = d.arrasto * vv + .05, solo = this.p.y - altura(this.p.x, this.p.z), ef = 1 + .12 * Math.exp(-solo * 2.5);
    this.v.x += (this.cima.x * this.empuxo * ef - vx * k) * dt; this.v.y += (this.cima.y * this.empuxo * ef - G - vy * k) * dt; this.v.z += (this.cima.z * this.empuxo * ef - vz * k) * dt; this.p.addScaledVector(this.v, dt); this.bat = Math.max(0, this.bat - dt / d.bateria * (.25 + .75 * (this.empuxo / G) ** 1.5));
    if (pref.modo === 'acro') { this.fr.set(0, 0, -1).applyQuaternion(this.q); this.rumo = Math.atan2(-this.fr.x, -this.fr.z); }
  }
  acel(y, Tm) { return y < 0 ? (1 + y) * G : G + y * (Tm - G); }   // manche no meio = pairar
  encosta() { const h = piso(this.p.x, this.p.z); if (this.v.length() < 3.2 && this.cima.y > .75 && this.p.y > h - .4) { this.p.y = h + .13; if (this.v.y < 0) this.v.y *= -.2; this.v.multiplyScalar(.5); return true; } return false; }
}
