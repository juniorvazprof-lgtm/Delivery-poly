// Reféns e a missão da casa: onde ficam, como seguem o jogador e quando a partida acaba.
import * as T from 'three';
import { caminho, colidir, visivel, mapa, luzDoLugar } from './mundo.js';
import { sombra } from './modelos.js';
import { Corpo, ik } from './corpo.js';
import { PONTOS, SAIDA } from './casa.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { clamp, lerp } = T.MathUtils, volta = a => Math.atan2(Math.sin(a), Math.cos(a)), giraX = a => new T.Quaternion().setFromAxisAngle(V(1, 0, 0), a);
const SOLTAR = 1.5;      // segundos segurando o botão

function capsula(o, d, a, b, r) {
  const u = b.clone().sub(a), w = o.clone().sub(a), B = d.dot(u), C = u.dot(u), D = d.dot(w), E = u.dot(w), n = C - B * B; let s = n > 1e-7 ? clamp((E - B * D) / n, 0, 1) : 0; const t = B * s - D; if (t < 0) return null;
  const q = o.clone().addScaledVector(d, t).distanceToSquared(a.clone().addScaledVector(u, s)); return q > r * r ? null : t - Math.sqrt(r * r - q);
}

export class Refem {
  constructor(gltf, n) {
    this.n = n; this.pos = V(); this.vel = V(); this.g = new T.Group(); const m = this.modelo = gltf.scene; sombra(m); this.g.add(m); this.ossos = {};
    m.traverse(o => { if (o.isBone) { o.userData.p0 = o.position.clone(); this.ossos[o.name] = o; } if (o.isMesh) { luzDoLugar(o.material); o.castShadow = false; } }); this.venda = m.getObjectByName('Venda');
    this.mix = new T.AnimationMixer(m); const a = r => this.mix.clipAction(gltf.animations.find(c => r.test(c.name))); this.acoes = { parado: a(/idle/i), andar: a(/walk/i), correr: a(/run/i) };
  }
  tocar(n) { const a = this.acoes[n]; if (a === this.atual) return; a.reset().fadeIn(.2).play(); this.atual?.fadeOut(.2); this.atual = a; }
  nascer([x, z, g, comodo]) {
    for (const n in this.ossos) { const o = this.ossos[n]; o.position.copy(o.userData.p0); o.quaternion.identity(); }
    Object.assign(this, { estado: 'preso', solto: 0, joelho: 1, corpo: null, rota: [], t: 0, medo: 0, comodo, giro: g * Math.PI / 180 }); this.pos.set(x, 0, z); this.vel.set(0, 0, 0); this.venda.visible = true; this.tocar('parado');
  }
  get vivo() { return this.estado !== 'morto'; }
  acerto(o, d, max) {
    if (!this.vivo) return null; const P = n => this.ossos[n].getWorldPosition(V()), h = P('Head').add(V(0, .08, 0)), a = [capsula(o, d, h, h.clone().add(V(0, .06, 0)), .11), capsula(o, d, P('Hips'), P('Neck'), .17), capsula(o, d, P('UpperLeg_L'), P('LowerLeg_L'), .09), capsula(o, d, P('UpperLeg_R'), P('LowerLeg_R'), .09)].filter(t => t !== null && t < max);
    return a.length ? { t: Math.min(...a), quem: this, refem: true } : null;
  }
  ferir(dir) { const p = Corpo.pontos(this.ossos); this.estado = 'morto'; this.corpo = new Corpo(this.ossos, this.g, { antes: p, dt: 1 / 60, dir, forca: .4, cabeca: true, musculo: .15 }); }
  soltar(dt) { this.solto += dt / SOLTAR; if (this.solto >= 1) { this.solto = 1; this.estado = 'livre'; this.venda.visible = false; return true; } return false; }
  tick(dt, jogador, outros) {
    if (this.corpo) { this.corpo.passo(dt); return; }
    const antes = this.pos.clone(); this.medo *= Math.exp(-dt * .8);
    if (this.estado === 'livre') this.seguir(dt, jogador, outros);
    this.vel.lerp(this.pos.clone().sub(antes).divideScalar(dt), 1 - Math.exp(-dt * 10)); const v = this.vel.length(), anda = v > .3; this.tocar(!anda ? 'parado' : v < 2.5 ? 'andar' : 'correr'); if (anda) this.atual.timeScale = v / (v < 2.5 ? 1.25 : 2.8);
    this.joelho = lerp(this.joelho, this.estado === 'preso' ? 1 : 0, 1 - Math.exp(-dt * 3.2)); this.mix.update(dt); this.g.position.copy(this.pos); this.g.rotation.y = this.giro; this.postura(dt);
  }
  seguir(dt, j, outros) {
    const d = this.pos.distanceTo(j.pos), perto = 1.5 + this.n * .8; this.t -= dt;
    if (d > perto && this.t < 0) { this.rota = caminho(this.pos, j.pos); if (this.rota.length > 2) this.rota.shift(); this.t = .35; } if (d < perto) this.rota = [];
    let p = this.rota[0]; if (p && p.clone().sub(this.pos).setY(0).length() < .28) { this.rota.shift(); p = this.rota[0]; }
    if (d > perto && d < 4 && visivel(V(this.pos.x, .8, this.pos.z), V(j.pos.x, .8, j.pos.z)) && !p) p = j.pos;
    if (p) { const q = p.clone().sub(this.pos).setY(0).normalize(), v = d > 4 ? 3.4 : d > perto + .8 ? 2.1 : 1.5; this.rumo ??= V(); this.rumo.lerp(q.multiplyScalar(v), 1 - Math.exp(-dt * 8)); this.pos.addScaledVector(this.rumo, dt); this.giro += volta(Math.atan2(this.rumo.x, this.rumo.z) - this.giro) * (1 - Math.exp(-dt * 9)); } else this.rumo?.set(0, 0, 0);
    // abre espaço para o jogador e para o outro refém
    for (const [q, r] of [[j.pos, .7], ...outros.filter(o => o !== this && o.estado === 'livre').map(o => [o.pos, .6])]) { const s = this.pos.clone().sub(q).setY(0), l = s.length(); if (l < r && l > .01) this.pos.addScaledVector(s.divideScalar(l), (r - l) * Math.min(1, dt * 7)); }
    colidir(this.pos, .26); if (this.pos.distanceTo(SAIDA) < 2.4) this.estado = 'salvo';
  }
  // preso: de joelhos, sentado nos calcanhares, mãos atrás; solto: anda curvado enquanto houver tiro
  postura(dt) {
    const o = this.ossos, k = this.joelho, h0 = o.Hips.userData.p0.y, t = performance.now() / 1000 + this.n * 3, r = Math.sin(t * (1.6 + this.medo * 3)) * (.012 + this.medo * .02), w = p => this.g.localToWorld(p), s = h0 / .89;
    o.Hips.position.x = o.Hips.userData.p0.x; o.Hips.position.z = o.Hips.userData.p0.z; const curva = k * (.16 + this.medo * .2) + (1 - k) * this.medo * .35;
    if (k > .01) o.Hips.position.y = lerp(o.Hips.position.y, .345 * s, k);
    o.Spine.quaternion.premultiply(giraX(curva * .6 + r)); o.Chest.quaternion.premultiply(giraX(curva * .5 + r)); o.Head.quaternion.premultiply(new T.Quaternion().setFromEuler(new T.Euler(k * (.22 + this.medo * .2), k * Math.sin(t * .45) * .35, k * Math.sin(t * .31) * .08))); this.g.updateMatrixWorld(true);
    if (k > .01) for (const [L, x] of [['L', 1], ['R', -1]]) {
      const q = o['UpperLeg_' + L].userData.p0.x, pe = o['Foot_' + L]; ik(o['UpperLeg_' + L], o['LowerLeg_' + L], pe, w(V(q * 1.15, .10 * s, -.05 * s)), V(x * .25, -.25, 1).transformDirection(this.g.matrixWorld), k);
      pe.quaternion.slerp(pe.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(this.g.quaternion).multiply(giraX(1.25)), k);
      ik(o['UpperArm_' + L], o['LowerArm_' + L], o['Hand_' + L], w(V(x * .045, .50 * s, -.20 * s)), V(x, -.2, -.6).transformDirection(this.g.matrixWorld), k); }
    else if (this.estado !== 'preso') for (const [L, x] of [['L', 1], ['R', -1]]) if (this.medo > .25) ik(o['UpperArm_' + L], o['LowerArm_' + L], o['Hand_' + L], o.Head.localToWorld(V(x * .13, .06, .02)), V(x, .1, .5).transformDirection(this.g.matrixWorld), clamp((this.medo - .25) * 2.5, 0, 1));   // protege a cabeça
  }
}

export class Missao {
  constructor(cena, gltfs) {
    this.a = gltfs.map((g, i) => new Refem(g, i)); this.g = new T.Group(); this.a.forEach(r => this.g.add(r.g)); this.cena = cena; this.fim = null; this.t = 0;
    this.marca = new T.Mesh(new T.RingGeometry(1.25, 1.4, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x59d27a, transparent: true, opacity: .7, depthWrite: false })); this.marca.position.set(SAIDA.x, .02, SAIDA.z); this.g.add(this.marca);
  }
  // dois pontos em cômodos diferentes; evita repetir o sorteio anterior
  sortear() {
    for (let i = 0; ; i++) { const a = PONTOS[Math.random() * PONTOS.length | 0], b = PONTOS[Math.random() * PONTOS.length | 0], chave = [PONTOS.indexOf(a), PONTOS.indexOf(b)].sort().join(); if (a[3] === b[3] || Math.hypot(a[0] - b[0], a[1] - b[1]) < 4 || (chave === this.ultimo && i < 20)) continue; this.ultimo = chave; return [a, b]; }
  }
  comecar(inimigos, jogador) {
    this.fim = null; this.t = 0; this.marca.visible = false; const p = this.sortear(); this.a.forEach((r, i) => r.nascer(p[i])); inimigos.unico = inimigos.calma = true;
    // um vigia perto de cada refém e um ou dois rondando
    const livres = [...mapa.ronda], vigia = p.map(q => { const c = V(q[0], 0, q[1]), dentro = livres.filter(r => Math.abs(r.x) < 7 && r.z < 4 && r.z > -7).sort((a, b) => a.distanceTo(c) - b.distanceTo(c)).find(r => r.distanceTo(c) > .7 && visivel(V(r.x, 1.2, r.z), V(c.x, 1.2, c.z))) || livres[0]; livres.splice(livres.indexOf(dentro), 1); return dentro; });
    inimigos.postos = vigia; inimigos.a.length && inimigos.quantos(0); inimigos.quantos(3 + (Math.random() < .5 ? 1 : 0), jogador);
  }
  get presos() { return this.a.filter(r => r.estado === 'preso'); }
  get salvos() { return this.a.filter(r => r.estado === 'salvo').length; }
  // refém preso ao alcance das mãos
  perto(j) { let m = null, md = 1.55; for (const r of this.presos) { const d = r.pos.distanceTo(j.pos); if (d < md && visivel(j.olho, V(r.pos.x, .7, r.pos.z))) { md = d; m = r; } } return m; }
  acerto(o, d, max) { let r = null; for (const e of this.a) { const q = e.acerto(o, d, r ? r.t : max); if (q) r = q; } return r; }
  barulho(p) { for (const r of this.a) if (r.vivo && r.pos.distanceTo(p) < 12) r.medo = 1; }
  tick(dt, j) {
    this.t += dt; for (const r of this.a) r.tick(dt, j, this.a); this.marca.visible = this.a.some(r => r.estado === 'livre'); this.marca.material.opacity = .5 + Math.sin(this.t * 3) * .2;
    if (this.fim) return; if (this.a.some(r => !r.vivo)) this.fim = 'refem'; else if (this.salvos === this.a.length) this.fim = 'vitoria';
  }
}
