import * as T from 'three';
import { caminho, colidir, visivel, raio } from './mundo.js';
import { sombra } from './modelos.js';

const RONDA = [[-3, 3.5], [-3.5, -5.5], [5, -5.5], [7, 3.5], [-4, -13], [5.5, -11], [-7.8, -4], [0, -18.5], [-7.8, -11]].map(([x, z]) => new T.Vector3(x, 0, z));
const ALTURA = 1.78, sorteia = a => a[Math.random() * a.length | 0];

export class Inimigo {
  constructor(cena, gltf, eventos) { this.cena = cena; this.ev = eventos; this.pos = new T.Vector3(); this.g = new T.Group(); cena.add(this.g); this.trocar(gltf); this.nascer(new T.Vector3(0, 0, 9)); }
  trocar(gltf, padrao = true) {
    this.g.clear(); const m = gltf.scene; sombra(m); this.modelo = m; m.scale.setScalar(1); m.position.set(0, 0, 0); this.osso = null;
    if (padrao) {
      const ak = m.getObjectByName('AK'); for (const o of ak.parent.children) if (!o.isBone && o !== ak) o.visible = false;   // só o fuzil fica na mão
    }
    this.mix = new T.AnimationMixer(m); this.acoes = {}; this.atual = null;
    const acha = (...rs) => { for (const r of rs) { const a = gltf.animations.find(a => r.test(a.name)); if (a) return this.mix.clipAction(a); } return null; };
    this.acoes = { parado: acha(/\|idle$/i, /^idle/i, /idle/i) || acha(/./), correr: acha(/run_gun/i, /run/i, /walk/i), atirar: acha(/idle_shoot/i, /shoot|fire|aim|attack/i), dor: acha(/hitreact|hit/i), morte: acha(/death|die/i) };
    this.tocar('parado', 0); this.mix.update(.01);
    if (padrao) { m.traverse(o => { if (o.isBone && /^Head/.test(o.name)) { this.osso ??= o; } }); if (this.osso) this.osso.scale.multiplyScalar(.66); }   // cabeça menos cartunesca
    m.updateMatrixWorld(true);
    const b = new T.Box3(); m.traverse(o => { if (o.isMesh && o.visible && (!padrao || /Body|Head/.test(o.name) || o.isSkinnedMesh)) b.expandByObject(o, true); });
    const k = ALTURA / Math.max(.01, b.max.y - b.min.y); m.scale.setScalar(k); m.position.y = -b.min.y * k; this.g.add(m);
  }
  tocar(n, f = .15) {
    const a = this.acoes[n] || this.acoes.parado; if (!a || a === this.atual) return;
    a.reset().fadeIn(f).play(); this.atual?.fadeOut(f);
    if (n !== 'parado' && n !== 'correr') { a.setLoop(T.LoopOnce); a.clampWhenFinished = true; } this.atual = a;
  }
  nascer(jogador) {
    const longe = [...RONDA].sort((a, b) => b.distanceTo(jogador) - a.distanceTo(jogador)); this.pos.copy(longe[Math.random() * 3 | 0]);
    this.vida = 100; this.morto = 0; this.estado = 'ronda'; this.rota = []; this.reacao = 0; this.tiro = 0; this.dor = 0; this.visto = null; this.t = 0; this.pausa = 1; this.giro = 0; this.g.rotation.set(0, 0, 0);
    this.modelo && this.tocar('parado', 0);
  }
  ouvir(p) { if (!this.morto && this.pos.distanceTo(p) < 30) { this.visto = p.clone(); if (this.estado === 'ronda') { this.estado = 'busca'; this.rota = []; } } }
  // corpo aproximado por três esferas; devolve {t, cabeca}
  acerto(o, d, max) {
    if (this.morto) return null; let r = null;
    for (const [y, raioE, cabeca] of [[1.62, .17, true], [1.2, .3], [.85, .27], [.4, .24]]) {
      const c = new T.Vector3(this.pos.x, y, this.pos.z).sub(o), a = c.dot(d), q = c.lengthSq() - a * a; if (a < 0 || q > raioE * raioE) continue;
      const t = a - Math.sqrt(raioE * raioE - q); if (t < max && (!r || t < r.t)) r = { t, cabeca: !!cabeca };
    } return r;
  }
  ferir(d, de) {
    if (this.morto) return false; this.vida -= d; this.visto = de.clone(); if (this.estado === 'ronda') this.estado = 'busca';
    if (this.vida <= 0) { this.morto = .001; this.acoes.morte ? this.tocar('morte', .08) : 0; return true; }
    if (this.dor <= 0) { this.dor = .35; this.atual = null; this.mix.stopAllAction(); this.tocar('dor', 0); } return false;
  }
  tick(dt, jogador) {
    this.mix.update(dt); this.g.position.copy(this.pos); this.g.rotation.y = this.giro;
    if (this.morto) { this.morto += dt; if (!this.acoes.morte) this.g.rotation.x = -Math.min(1.5, this.morto * 4); if (this.morto > 5) this.nascer(jogador.pos); return; }
    if ((this.dor -= dt) > 0) return;
    this.t -= dt; const olho = new T.Vector3(this.pos.x, 1.55, this.pos.z), alvo = jogador.olho, dist = olho.distanceTo(alvo);
    const frente = new T.Vector3(Math.sin(this.giro), 0, Math.cos(this.giro)), dir = alvo.clone().sub(olho).setY(0).normalize();
    const ve = !jogador.morto && dist < 32 && (this.estado !== 'ronda' || frente.dot(dir) > .35 || dist < 3) && visivel(olho, alvo);
    const vira = (d, v) => { let a = Math.atan2(d.x, d.z) - this.giro; a = Math.atan2(Math.sin(a), Math.cos(a)); this.giro += T.MathUtils.clamp(a, -v * dt, v * dt); return Math.abs(a); };
    if (ve) {
      if (this.estado !== 'ataque') { this.estado = 'ataque'; this.reacao = .55 + Math.random() * .35; this.rajada = 3; }
      this.visto = jogador.pos.clone(); this.tocar('atirar'); const erro = vira(dir, 7);
      if ((this.reacao -= dt) < 0 && erro < .15 && (this.tiro -= dt) < 0) {
        this.tiro = .13; this.acoes.atirar?.reset().play(); if (--this.rajada < 0) { this.rajada = 2 + (Math.random() * 3 | 0); this.tiro = .7 + Math.random() * .6; }
        const chance = T.MathUtils.clamp(.62 - dist * .017 - (jogador.vel > 1 ? .17 : 0) - (jogador.agachado ? .1 : 0) - Math.abs(jogador.inclina) * .12, .1, .6);
        const boca = olho.clone().addScaledVector(dir, .75); boca.y = 1.35; const ok = Math.random() < chance;
        const fim = alvo.clone(); if (!ok) fim.add(new T.Vector3((Math.random() - .5) * 1.4, Math.random() * .8, (Math.random() - .5) * 1.4)).addScaledVector(dir, 8);
        const d = fim.clone().sub(boca).normalize(), h = raio(boca, d, 60); this.ev.atirou(boca, d, ok ? null : h, ok);
      }
      return;
    }
    if (this.estado === 'ataque') { this.estado = 'busca'; this.rota = []; }
    if (this.estado === 'busca' && this.visto) {
      if (this.t < 0) { this.rota = caminho(this.pos, this.visto); this.t = 1; }
      if (this.pos.distanceTo(this.visto) < 1.2 || !this.rota.length) { this.estado = 'ronda'; this.visto = null; this.rota = []; this.pausa = 1.5; }
    }
    if (this.estado === 'ronda' && !this.rota.length) { this.tocar('parado'); this.giro += Math.sin(performance.now() / 900) * dt * .8; if ((this.pausa = (this.pausa ?? 1) - dt) < 0) { this.rota = caminho(this.pos, sorteia(RONDA)); this.pausa = 1 + Math.random() * 2; } return; }
    const p = this.rota[0]; if (!p) return; const d = p.clone().sub(this.pos).setY(0);
    if (d.length() < .25) { this.rota.shift(); return; }
    const v = this.estado === 'busca' ? 2.4 : 1.2; this.tocar('correr'); if (this.acoes.correr) this.acoes.correr.timeScale = v / 3.2;
    vira(d, 8); this.pos.addScaledVector(d.normalize(), v * dt); colidir(this.pos, .3);
  }
}
