// Alvos: veiculos nao tripulados do exercicio, torres que atiram, interferidor e asas voadoras.
import * as T from '../vendor/three.js';
import { altura, normal, piso, visivel, naEstrada, clamp, lerp, BASE } from './mundo.js';
import { novo, parte, MAT } from './modelos.js';
import * as FX from './efeitos.js';
import { som } from './som.js';
export const FICHA = {
  tanque: { nome: 'Blindado pesado', vida: 130, h: [1.85, 1.25, 3.2], frente: .55, lado: 1.1, pts: 300, torre: 'tanque.torre', arma: { alc: 120, cad: .16, raj: 6, pausa: 2.8, erro: .085, el: .8, dano: 16 } },
  blindado: { nome: 'Transporte 8x8', vida: 80, h: [1.5, 1.25, 3.5], frente: .85, lado: 1.2, pts: 200, torre: 'blindado.torre', arma: { alc: 140, cad: .2, raj: 5, pausa: 2.9, erro: .075, el: .8, dano: 18 } },
  caminhao: { nome: 'Caminhão', vida: 45, h: [1.3, 1.6, 3.6], frente: 1, lado: 1.2, pts: 100 },
  interferidor: { nome: 'Interferidor', vida: 60, h: [1.35, 1.7, 3.6], frente: 1, lado: 1.2, pts: 350 },
  antiaereo: { nome: 'Antiaéreo', vida: 75, h: [1.6, 1.4, 2.9], frente: .9, lado: 1.2, pts: 300, torre: 'antiaereo.torre', arma: { alc: 270, cad: .085, raj: 12, pausa: 2.2, erro: .046, el: .95, dano: 17 } },
  alvo: { nome: 'Carcaça', vida: 20, h: [1, .9, 2.3], frente: 1, lado: 1, pts: 50 }, asa: { nome: 'Asa voadora', vida: 10, h: [1.7, .3, 1.5], frente: 1, lado: 1, pts: 150, ar: true },
};
const V = new T.Vector3(), W = new T.Vector3(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), q0 = {}, S = a => (Math.random() * 2 - 1) * a;
export class Alvo {
  constructor(cena, tipo, x, z, rumo = 0) { this.tipo = tipo; this.f = FICHA[tipo]; this.o = novo(tipo); this.cena = cena; cena.add(this.o); this.p = this.o.position; this.p.set(x, piso(x, z), z); this.rumo = rumo; this.vida = this.f.vida; this.vivo = true; this.vel = 0; this.v = new T.Vector3(); this.c = new T.Vector3(); this.torre = this.f.torre && parte(this.o, this.f.torre); this.radar = parte(this.o, 'antiaereo.radar'); this.helice = parte(this.o, 'asa.helice'); this.gt = 0; this.arma = 0; this.tiros = 0; this.incl = this.f.ar ? 0 : 1; this.assenta(1); }
  assenta(k) { if (this.incl) { normal(this.p.x, this.p.z, V); if (this.via) V.set(0, 1, 0); Q.setFromUnitVectors(UP, V).multiply(this.o.quaternion.clone().setFromAxisAngle(UP, this.rumo)); if (this.via) Q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.atan(this.via.inc || 0))); this.o.quaternion.slerp(Q, k); } this.c.copy(this.p); if (!this.f.ar) this.c.y += this.f.h[1]; }
  naVia(s, vel) { this.s = s; this.vmax = vel; this.vel = vel; this.via = {}; this.desvio = 0; this.move(0, []); this.assenta(1); return this; }
  move(dt, todos) {
    if (this.f.ar) { this.t = (this.t || Math.random() * 9) + dt; const dx = BASE.x - this.p.x, dz = BASE.z - this.p.z, d = Math.hypot(dx, dz), alvoR = Math.atan2(-dx, -dz) + Math.sin(this.t * .6) * (d > 200 ? .5 : 0), e = Math.atan2(Math.sin(alvoR - this.rumo), Math.cos(alvoR - this.rumo)), g = clamp(e, -.5, .5); this.rumo += g * dt; const y = d > 260 ? altura(this.p.x, this.p.z) + this.alt + Math.sin(this.t * .9) * 7 : altura(BASE.x, BASE.z) + 2, vy = clamp((y - this.p.y) * (d > 260 ? .4 : 22 / Math.max(d, 20) * 1.0), -14, 6); this.v.set(-Math.sin(this.rumo) * 24, vy, -Math.cos(this.rumo) * 24); this.p.addScaledVector(this.v, dt); this.o.rotation.set(Math.atan2(vy, 24), this.rumo, g * 1.5, 'YXZ'); this.helice.rotation.z += dt * 60; this.c.copy(this.p); return; }
    if (!this.via) return; let vm = this.vmax, dv = 0; for (const a of todos) if (a !== this && a.via) { const f = a.s - this.s; if (a.vivo) { if (f > 0 && f < 15) vm = Math.min(vm, a.vel * .9); } else if (f > -7 && f < 24) dv = a.desvio > .5 ? -2.3 : 2.4; }
    this.vel += clamp(vm - this.vel, -6 * dt, 3 * dt); this.desvio = lerp(this.desvio, dv, 1 - Math.exp(-dt * .8)); this.s += this.vel * dt; naEstrada(this.s, this.via); const q = this.via; this.v.set(q.dx * this.vel, 0, q.dz * this.vel); this.p.set(q.x - q.dz * this.desvio, q.y + .04, q.z + q.dx * this.desvio); this.rumo = Math.atan2(-q.dx, -q.dz); if (Math.random() < dt * this.vel * .45) { W.set(q.x - q.dx * 3 + S(1), q.y + .4, q.z - q.dz * 3 + S(1)); FX.poeira(W, .9); }
  }
  atira(dt, dr, livre) {
    const a = this.f.arma; if (!this.torre) return; W.copy(this.c); W.y = this.p.y + this.f.h[1] * 2 + .3; const d = dr ? W.distanceTo(dr.p) : 1e9; if (this.radar) this.radar.rotation.y += dt * 3.2; let alvoG = 0, mira = false;
    if (d < a.alc * 1.25 && !dr.pousado) { this.ve = (this.ve || 0) - dt; if (this.ve <= 0) { this.ve = .3; this.vis = visivel(W, dr.p) && livre(W, dr.p); } if (this.vis) { const t = d / 230; V.copy(dr.p).addScaledVector(dr.v, t); V.sub(W); alvoG = Math.atan2(-V.x, -V.z) - this.rumo; mira = V.y / d < a.el; } }
    const e = Math.atan2(Math.sin(alvoG - this.gt), Math.cos(alvoG - this.gt)); this.gt += clamp(e, -1.7 * dt, 1.7 * dt); this.torre.rotation.y = this.gt; this.arma -= dt; if (!mira || Math.abs(e) > .12 || d > a.alc || this.arma > 0) return;
    this.tiros++; this.arma = this.tiros % a.raj ? a.cad : a.pausa * (.8 + Math.random() * .5); V.normalize(); V.x += S(a.erro); V.y += S(a.erro); V.z += S(a.erro); V.normalize(); const p = W.clone().addScaledVector(V, 3.1); FX.TRACO.push({ p, v: V.clone().multiplyScalar(230), t: 1.6, dano: a.dano }); FX.clarao(p); som.tiro(d);
  }
  // distancia do ponto ate a caixa do alvo; guarda o ponto local em L
  dist(p, L = V) { L.copy(p).sub(this.c); if (this.f.ar) L.applyQuaternion(Q.copy(this.o.quaternion).invert()); else L.applyAxisAngle(UP, -this.rumo); const h = this.f.h; return Math.hypot(Math.max(0, Math.abs(L.x) - h[0]), Math.max(0, Math.abs(L.y) - h[1]), Math.max(0, Math.abs(L.z) - h[2])); }
  leva(p, forca, raio) { if (!this.vivo) return null; const L = new T.Vector3(), d = this.dist(p, L); if (d > raio) return null; const h = this.f.h; let m, onde; if (L.y > h[1] * .75) { m = 1.5; onde = 'por cima'; } else if (L.z > h[2] * .7) { m = 1.5; onde = 'por trás'; } else if (L.z < -h[2] * .75) { m = this.f.frente; onde = 'de frente'; } else { m = this.f.lado; onde = 'de lado'; } const dano = d < .9 ? forca * m : forca * .55 * (1 - d / raio); this.vida -= dano; if (this.vida <= 0) { this.morre(); return { morto: true, onde, direto: d < .9 }; } if (dano > 15) FX.incendio(this.p, .35, 14); this.vmax = (this.vmax || 0) * (dano > 40 ? .55 : 1); return { morto: false, onde, dano, direto: d < .9 }; }
  morre() { this.vivo = false; this.vel = 0; som.explosao(this.c, 1.5); if (this.f.ar) { FX.explosao(this.c, .8, false); this.cena.remove(this.o); return; } FX.explosao(this.c, 1.55); FX.incendio(this.p, 1.15, 90); this.o.traverse(o => { if (o.isMesh) o.material = MAT.queimado; }); this.o.rotateZ(S(.07)); this.o.position.y -= .12; if (this.tipo === 'tanque' && this.torre) this.voa = new T.Vector3(S(2.5), 9 + Math.random() * 5, S(2.5)); }
  restos(dt) { if (!this.voa) return; const t = this.torre; this.ty ??= t.position.y; this.voa.y -= 9.8 * dt; t.position.addScaledVector(this.voa, dt); t.rotation.x += dt * 1.7; t.rotation.z += dt * 1.1; if (t.position.y < .2 && this.voa.y < 0) { t.position.y = .25; t.rotation.set(Math.PI * .96, this.gt, .25); t.position.x = 2.9; t.position.y = 2.3; this.voa = null; } }
  some() { this.cena.remove(this.o); }
}
