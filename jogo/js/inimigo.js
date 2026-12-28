import * as T from 'three';
import { caminho, colidir, visivel, raio } from './mundo.js';
import { sombra } from './modelos.js';
import { montar, luvas, PULSO } from './arma.js';
import { Corpo, ik } from './corpo.js';

const RONDA = [[-3, 3.5], [-3.5, -5.5], [5, -5.5], [7, 3.5], [-4, -13], [5.5, -11], [-7.8, -4], [0, -18.5], [-7.8, -11]].map(([x, z]) => new T.Vector3(x, 0, z));
const ALTURA = 1.78, sorteia = a => a[Math.random() * a.length | 0];

// balaclava com abertura nos olhos, farda mais escura e gasta
function vestirSoldado(cena) {
  cena.updateMatrixWorld(true); cena.userData.olho = cena.getObjectByName('Head').getWorldPosition(new T.Vector3()).y + .085;
  cena.traverse(o => {
    if (!o.isMesh || o.material.userData.ok) return; const m = o.material; m.userData.ok = true; m.metalness = 0; m.roughness = Math.max(.75, m.roughness);
    if (/Skin|Face|Hair/.test(m.name)) {
      m.onBeforeCompile = s => {
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=position;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;').replace('#include <map_fragment>', `#include <map_fragment>
float ab=smoothstep(.026,.022,abs(vB.y-OLHO))*step(.03,vB.z)*smoothstep(.066,.06,abs(vB.x));float tr=.8+.2*sin(vB.y*1400.)*sin((vB.x+vB.z)*1100.);diffuseColor.rgb=mix(vec3(.016,.017,.02)*tr,diffuseColor.rgb*.6,ab);`.replace('OLHO', (cena.userData.olho).toFixed(4)));
      }; m.customProgramCacheKey = () => 'balaclava' + cena.userData.olho;
    } else m.color.multiplyScalar(/Camo|Scarf|Snow/.test(m.name) ? .5 : .55);
  });
}

export class Inimigo {
  constructor(cena, eventos) { this.cena = cena; this.ev = eventos; this.pos = new T.Vector3(); this.g = new T.Group(); cena.add(this.g); this.soldados = []; this.armas = []; this.escolha = -1; this.maos = luvas(0x15161a); this.mira = 0; this.pe = 0; this.rec = 0; this.anda = 0; }
  // soldado do pacote
  novoSoldado(nome, gltf) { vestirSoldado(gltf.scene); this.soldados.push({ nome, gltf }); }
  novaArma(def, cena) { const a = montar(def, cena); a.g.traverse(m => { if (m.isMesh && !m.material.envMap && this.env) m.material.envMap = this.env; }); this.armas.push(a); return a; }
  equipar() {
    const lista = this.soldados.filter(s => this.escolha < 0 || s.nome === this.escolha); if (this.enviado || !lista.length) return;
    this.trocar(sorteia(lista).gltf, true); this.arma?.g.removeFromParent(); this.arma = sorteia(this.armas); this.g.add(this.arma.g);
    this.maos.forEach((m, i) => { const k = i ? this.arma.esq : this.arma.dir, p = k.p.clone(); if (i) p.z = Math.max(p.z, -.13); m.position.copy(p); m.quaternion.copy(k.q); this.arma.g.add(m); });
  }
  trocar(gltf, pacote = false) {
    if (!pacote) { this.enviado = true; this.arma?.g.removeFromParent(); }
    this.corpo = null; const m = gltf.scene;
    if (this.modelo !== m) {
      this.modelo?.removeFromParent(); this.modelo = m; sombra(m); this.mix = new T.AnimationMixer(m); this.atual = null;
      const acha = (...rs) => { for (const r of rs) { const a = gltf.animations.find(a => r.test(a.name)); if (a) return this.mix.clipAction(a); } return null; };
      this.acoes = { parado: acha(/\|idle$/i, /^idle/i, /idle/i) || acha(/./), andar: acha(/walk/i, /run/i), correr: acha(/run_gun/i, /run/i, /walk/i), atirar: acha(/idle_shoot/i, /shoot|fire|aim|attack/i), dor: acha(/hitreact|hit/i), morte: acha(/death|die/i) };
      this.ossos = null; if (pacote) { this.ossos = {}; m.traverse(o => { if (o.isBone) { o.userData.p0 ??= o.position.clone(); this.ossos[o.name] = o; } }); }
      m.scale.setScalar(1); m.position.set(0, 0, 0); m.updateMatrixWorld(true);
      if (!pacote) { this.tocar('parado', 0); this.mix.update(.01); m.updateMatrixWorld(true); const b = new T.Box3().setFromObject(m, true), k = ALTURA / Math.max(.01, b.max.y - b.min.y); m.scale.setScalar(k); m.position.y = -b.min.y * k; }
      this.g.add(m);
    }
    if (this.ossos) for (const n in this.ossos) { const o = this.ossos[n]; o.position.copy(o.userData.p0); o.quaternion.identity(); o.scale.setScalar(1); }
  }
  // depois da animação: tronco de lado, arma no ombro, mãos presas à arma e pernas em base de tiro
  postura(dt, alvo) {
    const o = this.ossos, a = this.arma; if (!o || !a) return; const quer = this.estado === 'ataque' ? 1 : this.estado === 'busca' ? .72 : 0;
    this.mira += (quer - this.mira) * (1 - Math.exp(-dt * 7)); this.pe += ((this.estado === 'ataque' ? 1 : 0) - this.pe) * (1 - Math.exp(-dt * 6)); this.rec *= Math.exp(-dt * 14); this.susto = (this.susto || 0) * Math.exp(-dt * 7);
    const m = this.mira, tw = -(.32 + .3 * m), eixoY = new T.Vector3(0, 1, 0), eixoX = new T.Vector3(1, 0, 0), qy = v => new T.Quaternion().setFromAxisAngle(eixoY, v), qx = v => new T.Quaternion().setFromAxisAngle(eixoX, v);
    o.Hips.position.y -= .07 * this.pe + .02 * m; o.Spine.quaternion.premultiply(qy(tw * .5)).multiply(qx(.1 * m + this.susto * .35)); o.Chest.quaternion.premultiply(qy(tw * .5)).multiply(qx(.06 * m)); o.Head.quaternion.premultiply(qy(-tw)).premultiply(qx(-.1 * m + .1));
    this.g.updateMatrixWorld(true); const ch = this.g.worldToLocal(o.Head.getWorldPosition(new T.Vector3())), d = alvo ? this.pos.distanceTo(alvo) : 9, pit = alvo ? Math.atan2(alvo.y - ch.y - .05, d) : 0, lerp = T.MathUtils.lerp, L = a.def.len, curta = L < .3;
    const pz = curta ? lerp(.3, .47, m) : .03 + L * .5 + lerp(-.04, 0, m) - Math.max(0, L - .85) * .3;
    a.g.position.set(lerp(-.05, -.045, m), lerp(ch.y - .44, ch.y + .045 - a.mira, m), ch.z + pz - this.rec * .035);
    a.g.rotation.order = 'YXZ'; a.g.rotation.set(lerp(-.62, pit, m) + this.rec * .05 - this.susto * .5, Math.PI + lerp(.5, 0, m), 0); this.g.updateMatrixWorld(true);
    const lado = v => new T.Vector3(...v).transformDirection(this.g.matrixWorld);
    this.maos.forEach((h, i) => { const s = i ? 'L' : 'R', p = h.localToWorld(PULSO(i ? -1 : 1).multiplyScalar(.85)); ik(o['UpperArm_' + s], o['LowerArm_' + s], o['Hand_' + s], p, lado([i ? .5 : -.7, -1, -.1]), 1); o['Hand_' + s].scale.setScalar(.001); });
    if (this.pe > .01) for (const [s, x, z] of [['L', .12, .17], ['R', -.13, -.17]]) { ik(o['UpperLeg_' + s], o['LowerLeg_' + s], o['Foot_' + s], this.g.localToWorld(new T.Vector3(x, .09, z)), lado([x, 0, 1]), this.pe); const f = o['Foot_' + s]; f.quaternion.slerp(f.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(this.g.quaternion).multiply(qy(x * 2)), this.pe); }
  }
  cair(dir, cabeca) {
    this.g.updateMatrixWorld(true); this.corpo = new Corpo(this.ossos, this.g, dir, cabeca, this.maos);
    const a = this.arma.g; this.cena.attach(a); this.solta = { v: new T.Vector3(dir.x * .6, .6, dir.z * .6), w: 2 + Math.random() * 3 };
  }
  tocar(n, f = .15) {
    const a = this.acoes[n] || this.acoes.parado; if (!a || a === this.atual) return;
    a.reset().fadeIn(f).play(); this.atual?.fadeOut(f);
    if (n !== 'parado' && n !== 'correr' && n !== 'andar') { a.setLoop(T.LoopOnce); a.clampWhenFinished = true; } this.atual = a;
  }
  nascer(jogador) {
    const longe = [...RONDA].sort((a, b) => b.distanceTo(jogador) - a.distanceTo(jogador)); this.pos.copy(longe[Math.random() * 3 | 0]);
    this.equipar(); this.vida = 100; this.morto = 0; this.solta = null; this.mira = this.pe = this.rec = this.susto = 0; this.estado = 'ronda'; this.rota = []; this.reacao = 0; this.tiro = 0; this.dor = 0; this.visto = null; this.t = 0; this.pausa = 1; this.giro = 0; this.g.rotation.set(0, 0, 0);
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
  ferir(d, de, dir, cabeca) {
    if (this.morto) return false; this.vida -= d; this.visto = de.clone(); if (this.estado === 'ronda') this.estado = 'busca';
    if (this.vida <= 0) { this.morto = .001; this.ossos ? this.cair(dir, cabeca) : this.acoes.morte && this.tocar('morte', .08); return true; }
    if (this.dor <= 0) { this.dor = .35; this.atual = null; this.mix.stopAllAction(); if (this.ossos) { this.susto = 1; this.tocar('parado', 0); } else this.tocar('dor', 0); } return false;
  }
  tick(dt, jogador) {
    if (this.corpo) {
      this.morto += dt; this.corpo.passo(dt); const s = this.solta, a = this.arma.g;
      if (s && a.position.y > .035) { s.v.y -= 9.8 * dt; a.position.addScaledVector(s.v, dt); a.rotation.z = Math.min(1.5, a.rotation.z + s.w * dt); a.rotation.x *= Math.exp(-dt * 5); if (a.position.y <= .035) { a.position.y = .035; a.rotation.x = 0; a.rotation.z = 1.5; } }
      if (this.morto > 7) { this.corpo = null; this.arma.g.rotation.set(0, 0, 0); this.nascer(jogador.pos); } return;
    }
    this.mix.update(dt); if (this.ossos) this.ossos.Hips.position.x = this.ossos.Hips.position.z = 0; this.g.position.copy(this.pos); this.g.rotation.y = this.giro; this.pensar(dt, jogador);
    if (!this.morto) { this.g.position.copy(this.pos); this.g.rotation.y = this.giro; this.postura(dt, this.estado === 'ataque' ? jogador.olho : null); }
  }
  pensar(dt, jogador) {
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
        this.tiro = .13; this.acoes.atirar?.reset().play(); this.rec = 1; if (--this.rajada < 0) { this.rajada = 2 + (Math.random() * 3 | 0); this.tiro = .7 + Math.random() * .6; }
        const chance = T.MathUtils.clamp(.62 - dist * .017 - (jogador.vel > 1 ? .17 : 0) - (jogador.agachado ? .1 : 0) - Math.abs(jogador.inclina) * .12, .1, .6);
        const boca = olho.clone().addScaledVector(dir, .75); boca.y = 1.35; if (this.ossos) this.arma.g.localToWorld(boca.copy(this.arma.boca)); const ok = Math.random() < chance;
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
    const v = this.estado === 'busca' ? 2.4 : 1.2; const busca = this.estado === 'busca', passo = this.ossos && !busca ? 'andar' : 'correr'; this.tocar(passo); if (this.acoes[passo]) this.acoes[passo].timeScale = v / (passo === 'andar' ? 1.35 : 3);
    vira(d, 8); this.pos.addScaledVector(d.normalize(), v * dt); colidir(this.pos, .3);
  }
}
