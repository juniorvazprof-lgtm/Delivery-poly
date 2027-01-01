// Esquadra inimiga: cada soldado tem um papel (segurar, flanquear, avançar) e todos dividem o que sabem.
import { Tropeco } from './tropeco.js';
import * as T from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { caminho, abrigo, pisavel, colidir, visivel, enxerga, raio, mapa } from './mundo.js';
import { sombra } from './modelos.js';
import { montar } from './arma.js';
import { maoFixa } from './mao.js';
import { ik } from './corpo.js';
import { Queda, escolher } from './queda.js';
import { Passo } from './passo.js';

// pontos de ronda e de abrigo vêm do mapa
const ALTURA = 1.78, sorteia = a => a[Math.random() * a.length | 0], V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), { clamp, lerp } = T.MathUtils, entre = (a, b) => a + Math.random() * (b - a), volta = a => Math.atan2(Math.sin(a), Math.cos(a));
const PAPEIS = ['avanca', 'flanco', 'fixa'], PROTEGE = { avanca: .7, flanco: .85, fixa: 1 };   // chance de procurar abrigo ao trocar tiro
export const NIVEIS = { recruta: { reacao: 1.7, mira: .55, pausa: 1.6, aviso: 1.8, memoria: .7, nome: 'Recruta' }, soldado: { reacao: 1, mira: .85, pausa: 1, aviso: 1, memoria: 1, nome: 'Soldado' }, veterano: { reacao: .6, mira: 1.2, pausa: .65, aviso: .6, memoria: 1.5, nome: 'Veterano' } };
// partes do corpo que a bala pode pegar: [zona, osso inicial, osso final, raio]
// Regra do Bodycam: 100 de vida, sem colete, e o lugar do tiro multiplica o dano da arma. Vale para os dois lados.
export const ZONAS = { cabeca: 10, peito: 4, barriga: 2.5, braco: 1, perna: 1 };
// onde pega o tiro que acerta o jogador: chance pelo tamanho de cada parte; atrás de cobertura só sobra a parte de cima
const ALVO = { cabeca: .06, peito: .22, barriga: .20, braco: .26, perna: .26 };
function sortearZona(baixo) { const k = Object.keys(ALVO).filter(z => baixo || (z !== 'perna' && z !== 'barriga')); let r = Math.random() * k.reduce((s, z) => s + ALVO[z], 0); return k.find(z => (r -= ALVO[z]) < 0) || 'braco'; }
const PARTES = [['braco', 'UpperArm_L', 'LowerArm_L', .075], ['braco', 'LowerArm_L', 'Hand_L', .06], ['braco', 'UpperArm_R', 'LowerArm_R', .075], ['braco', 'LowerArm_R', 'Hand_R', .06], ['perna', 'UpperLeg_L', 'LowerLeg_L', .1], ['perna', 'LowerLeg_L', 'Foot_L', .08], ['perna', 'UpperLeg_R', 'LowerLeg_R', .1], ['perna', 'LowerLeg_R', 'Foot_R', .08]];
// um ponto onde dá para pisar, até 'erro' metros de p
function aproximar(p, erro) { for (let i = 0; i < 8; i++) { const a = Math.random() * 6.283, r = erro * Math.sqrt(entre(.1, 1)) * (1 - i * .1), q = pisavel(p.x + Math.sin(a) * r, p.y, p.z + Math.cos(a) * r); if (q) return q; } return p.clone(); }
const EY = V(0, 1, 0), EX = V(1, 0, 0), qy = v => new T.Quaternion().setFromAxisAngle(EY, v), qx = v => new T.Quaternion().setFromAxisAngle(EX, v);

// distância entre o raio da bala e um segmento; devolve t no raio se passar a menos de r
function capsula(o, d, a, b, r) {
  const u = b.clone().sub(a), w = o.clone().sub(a), B = d.dot(u), C = u.dot(u), D = d.dot(w), E = u.dot(w), n = C - B * B; let s = n > 1e-7 ? clamp((E - B * D) / n, 0, 1) : 0; const t = B * s - D; if (t < 0) return null;
  const q = o.clone().addScaledVector(d, t).distanceToSquared(a.clone().addScaledVector(u, s)); return q > r * r ? null : t - Math.sqrt(r * r - q);
}

export class Inimigo {
  constructor(cena, eventos, grupo, n) {
    this.cena = cena; this.ev = eventos; this.grupo = grupo; this.n = n; this.pos = V(); this.g = new T.Group(); cena.add(this.g); this.armas = []; this.mira = this.pe = this.rec = this.baixo = 0; this.vel = V(); this.pisada = 0; this.desdePisada = 1; this.trop = new Tropeco(); this.tonto = 0;
    this.maos = [1, -1].map(L => { const m = sombra(new T.Mesh(maoFixa(L, L > 0 ? 'gatilho' : 'apoio').g, maoFixa(L, 'solta').mat)); m.userData.L = L; return m; });
  }
  armar(k, fita) { const [d, cena] = k; let a = this.armas.find(a => a.def === d && a.fita === fita); if (!a) { a = montar(d, cena.clone(true), null, fita); a.fita = fita; this.armas.push(a); } return a; }
  equipar() {
    const G = this.grupo; if (G.enviado || !G.gente.length || !G.arsenal.length) return;
    // cada um tem um corpo; repete só quando faltam modelos
    const uso = q => G.a.filter(e => e !== this && !e.morto && e.origem === q.gltf).length, pode = G.farda ? G.gente.filter(G.farda) : G.gente, q = G.gente.find(q => q.nome === G.escolha) || [...(pode.length ? pode : G.gente)].sort((a, b) => uso(a) - uso(b) || Math.random() - .5)[0]; this.trocar(q.gltf, true, q.jeito); this.solto = !!q.jeito?.solto; this.maos.forEach(m => { m.material = G.mao?.(q) || m.material; });
    this.arma?.g.removeFromParent(); this.arma = this.armar(sorteia(G.arsenal), q.lado === 'bandido'); const a = this.arma; a.g.position.set(0, 0, 0); this.g.add(a.g); this.pente = a.def.pente;
    this.maos.forEach((m, i) => { const k = i ? a.esq : a.dir, p = k.p.clone(); if (i) p.z = Math.max(p.z, -.17); m.geometry = maoFixa(m.userData.L, i ? (a.def.dupla ? 'cobrir' : 'apoio') : 'gatilho').g; m.position.copy(p); m.quaternion.copy(k.q); a.g.add(m); });
  }
  trocar(gltf, pacote = false, jeito = null) {
    if (!pacote) { this.arma?.g.removeFromParent(); } this.corpo = this.queda = null;
    if (this.origem !== gltf) {
      this.origem = gltf; this.modelo?.removeFromParent(); const m = this.modelo = clone(gltf.scene); sombra(m); this.mix = new T.AnimationMixer(m); this.atual = null;
      const acha = (...rs) => { for (const r of rs) { const a = gltf.animations.find(a => r.test(a.name)); if (a) return this.mix.clipAction(a); } return null; };
      this.acoes = { parado: acha(/\|idle$/i, /^idle/i, /idle/i) || acha(/./), andar: acha(/walk/i, /run/i), correr: acha(/run_gun/i, /run/i, /walk/i), atirar: pacote ? null : acha(/idle_shoot/i, /shoot|fire|aim|attack/i), dor: acha(/hitreact|hit/i), morte: acha(/death|die/i) };
      this.ossos = this.passo = null; if (pacote) { this.ossos = {}; m.traverse(o => { if (o.isBone) { o.userData.p0 = o.position.clone(); this.ossos[o.name] = o; } }); this.passo = new Passo(this.ossos, jeito); }
      m.scale.setScalar(1); m.position.set(0, 0, 0); m.updateMatrixWorld(true);
      if (!pacote) { this.tocar('parado', 0); this.mix.update(.01); m.updateMatrixWorld(true); const b = new T.Box3().setFromObject(m, true), k = ALTURA / Math.max(.01, b.max.y - b.min.y); m.scale.setScalar(k); m.position.y = -b.min.y * k; }
      this.g.add(m);
    }
    if (this.ossos) for (const n in this.ossos) { const o = this.ossos[n]; o.position.copy(o.userData.p0); o.quaternion.identity(); o.scale.setScalar(1); }
    if (this.passo) this.passo.novo = true;
  }
  // depois da animação: pernas seguem o passo, tronco segue a mira, arma no ombro, mãos presas à arma
  postura(dt, alvo) {
    const o = this.ossos, a = this.arma; if (!o || !a) return; const P = this.passo, longe = this.pos.distanceToSquared(mapa.camera || this.pos) > 484, v = this.vel.length(), corre = v > 2.7, luta = this.estado !== 'ronda', solto = this.solto, cint = this.aponta && this.cintura;
    const E = this.trop, ds = this.tonto, gs = Math.sin(this.giro), gc = Math.cos(this.giro), inc = ds > .01 ? V(E.inc.x * gc - E.inc.z * gs, 0, E.inc.x * gs + E.inc.z * gc) : null;
    const quer = ds > .3 ? .3 : this.recarrega > 0 ? .35 : cint ? .12 : this.aponta ? 1 : corre ? 0 : solto ? (luta ? .45 : 0) : luta ? .8 : .1; this.leva = lerp(this.leva || 0, v > (this.leva > .5 ? 1.9 : 2.25) && !this.aponta && this.recarrega <= 0 ? 1 : 0, 1 - Math.exp(-dt * 7)); this.ci = lerp(this.ci || 0, cint ? 1 : 0, 1 - Math.exp(-dt * 10));
    this.mira += (quer - this.mira) * (1 - Math.exp(-dt * 9)); this.rec *= Math.exp(-dt * 14); this.susto = (this.susto || 0) * Math.exp(-dt * 7);
    P.pose(); const m = this.mira, tw = -(solto ? .2 + .34 * m : .3 + .32 * m) * (1 - .8 * this.leva), qd = P.quadril, B = this.baixo, q3 = o.Chest.quaternion.y * 1.6;
    P.pisar(dt, this.g, this.pos, this.giro, .015 * m + .34 * B + (solto ? 0 : .025 * P.luta) + .2 * E.dobra, B, longe, inc);
    const tz = clamp(this.tomba || 0, -1, 1) * .1;
    o.Spine.quaternion.premultiply(qy(tw * .5 - qd * .5)).multiply(qx(.03 * m + this.susto * .3 + .1 * B + (inc ? clamp(-inc.z * .7, -.12, .22) : 0) + E.dobra * .12)); o.Chest.quaternion.premultiply(qy(tw * .5 - qd * .5 + this.susto * .3 * (this.ladoDor || 0) + E.torce * .5)).multiply(qx(.02 * m)).multiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -tz)); const cab = this.espiar(dt, corre); o.Chest.quaternion.premultiply(qy(cab * .35)); o.Head.updateWorldMatrix(true, false);
    // a cabeça fica de pé olhando para onde interessa, com um resto do balanço do corpo
    { const cx = alvo ? clamp(-Math.atan2(alvo.y - this.pos.y - 1.5, Math.hypot(alvo.x - this.pos.x, alvo.z - this.pos.z)), -.5, .5) : 0, w = o.Head.getWorldQuaternion(new T.Quaternion()), pai = o.Neck.getWorldQuaternion(new T.Quaternion()).invert(); w.slerp(qy(this.giro + (this.olha || 0) + cab).multiply(qx(cx + .06 + .06 * m)), .72); o.Head.quaternion.copy(pai.multiply(w)); }
    this.g.updateMatrixWorld(true); const ch = this.g.worldToLocal(o.Head.getWorldPosition(V())), d = alvo ? Math.hypot(alvo.x - this.pos.x, alvo.z - this.pos.z) : 9, pit = alvo ? Math.atan2(alvo.y - this.pos.y - ch.y - .05 + .4 * this.ci, d) : 0, c1 = this.ci, L = a.def.len, curta = L < .3;
    const om = this.g.worldToLocal(o.UpperArm_L.getWorldPosition(V())).add(this.g.worldToLocal(o.UpperArm_R.getWorldPosition(V()))).z / 2, pz = -clamp((ch.z - om - .06) * .8, 0, .2) + (curta ? lerp(.3, .47, m) : .03 + L * .5 + lerp(-.04, 0, m) - Math.max(0, L - .85) * .3), rq = this.recarrega > 0 ? Math.sin(Math.min(1, this.recarrega / 2.2) * Math.PI) : 0;
    a.g.position.set(ch.x * m + lerp(-.05, -.045, m), lerp(ch.y - (solto ? .47 : .42) + .06 * c1, ch.y + .045 - a.mira, m), ch.z + pz + (solto ? -.04 : 0) * (1 - m) - this.rec * .035);
    a.g.rotation.order = 'YXZ'; a.g.rotation.set(lerp(lerp(solto ? -.78 : -.5, pit, c1), pit, m) + this.rec * .05 - this.susto * .4 + rq * .3, Math.PI + lerp(lerp(solto ? .62 : .42, 0, c1), 0, m) + q3 * (1 - m) * (1 - c1), rq * .5 + (solto ? .16 * c1 : 0));
    // correndo, a arma vai cruzada e colada no peito, e anda junto com ele
    if (this.leva > .01) {
      const w = this.leva * this.leva * (3 - 2 * this.leva), f = P.fase * Math.PI * 4, c = o.Chest, q = new T.Quaternion().setFromRotationMatrix(this.g.matrixWorld).invert().multiply(new T.Quaternion().setFromRotationMatrix(c.matrixWorld)), p = this.g.worldToLocal(c.localToWorld(V(solto ? .01 : -.005, (solto ? -.15 : -.1) + Math.sin(f) * .012, .25 + Math.min(.05, L * .04))));
      q.slerp(qy(0), .35).multiply(new T.Quaternion().setFromEuler(new T.Euler((solto ? -.62 : -.42) + Math.sin(f + .8) * .035, Math.PI + (curta ? .75 : 1.02), 0, 'YXZ'))); a.g.position.lerp(p, w); a.g.quaternion.slerp(q, w);
    }
    if (ds > .01 || Math.abs(E.torce) > .02) { a.g.position.y -= .07 * ds; a.g.rotateX(-.35 * ds); a.g.rotateZ(E.torce * .45); }   // desequilibrado, o cano cai e a arma vira na mão
    this.g.updateMatrixWorld(true); this.segurar();
  }
  // braços alcançam as mãos, que estão presas à arma
  segurar() { const o = this.ossos; this.arma.g.updateWorldMatrix(true, true); this.maos.forEach((h, i) => { const s = i ? 'L' : 'R'; ik(o['UpperArm_' + s], o['LowerArm_' + s], o['Hand_' + s], h.localToWorld(maoFixa(h.userData.L, 'solta').pulso.clone()), V(i ? .5 : -.7, -1, -.1).transformDirection(this.g.matrixWorld)); }); }
  // a arma cai e as mãos abrem na ponta dos braços
  largar(dir) {
    const a = this.arma.g, o = this.ossos; this.cena.attach(a); this.solta = { v: V(dir.x * .6 + entre(-.4, .4), .5, dir.z * .6 + entre(-.4, .4)), w: entre(2, 5) };
    this.maos.forEach((m, i) => { const s = i ? 'L' : 'R', k = maoFixa(m.userData.L, 'solta'), c = o['Hand_' + s].userData.p0, q = new T.Quaternion().setFromUnitVectors(V(0, 0, -1), c.clone().normalize()); m.geometry = k.g; o['LowerArm_' + s].add(m); m.quaternion.copy(q); m.position.copy(c).sub(k.pulso.clone().applyQuaternion(q)); });
  }
  tocar(n, f = .15) {
    const a = this.acoes[n] || this.acoes.parado; if (!a || a === this.atual) return;
    a.reset().fadeIn(f).play(); this.atual?.fadeOut(f);
    if (n !== 'parado' && n !== 'correr' && n !== 'andar') { a.setLoop(T.LoopOnce); a.clampWhenFinished = true; } this.atual = a;
  }
  nascer(jogador) {
    const olho = V(jogador.x, jogador.y + 1.6, jogador.z), nota = p => p.distanceTo(jogador) + (visivel(olho, V(p.x, p.y + 1.5, p.z)) ? 0 : 9) - (this.grupo.a.some(e => e !== this && !e.morto && e.pos.distanceTo(p) < 2) ? 12 : 0) + Math.random() * 4;
    this.posto = this.grupo.unico && this.grupo.postos?.[this.n] || null; const B = this.grupo.base; if (B) { const k = this.n; if (B.nascem) this.pos.copy(B.nascem[k % B.nascem.length]); else this.pos.set(B.p.x + [-1.7, 1.7, -3.3, 3.3, 0, -5][k % 6] * (B.vira || 1), B.p.y, B.p.z + (k === 4 ? 1.6 : k > 1 ? .7 : 0) * B.lado); colidir(this.pos, .3); } else this.pos.copy(this.posto || [...mapa.ronda].sort((a, b) => nota(b) - nota(a))[0]); this.equipar();
    Object.assign(this, { vida: 100, morto: 0, solta: null, corpo: null, queda: null, mira: 0, pe: 0, baixo: 0, rec: 0, susto: 0, estado: 'ronda', rota: [], reacao: 0, tiro: 0, dor: 0, t: 0, pausa: 1, giro: Math.random() * 6, memoria: 99, mov: 0, recarrega: 0, rajada: 3, quadril: 0, papel: this.posto ? 'fixa' : PAPEIS[this.n % 3], alvo: null, troca: 0, trecho: 0, andou: 0, recua: 0, cob: null, semCob: 0, poca: 0, gota: 0, aponta: false, abaixa: false, tonto: 0, cede: 0, cego: 0, perigo: null, sabe: null, recado: null }); this.trop.zera(); this.vel.set(0, 0, 0); this.antes = this.pos.clone(); this.g.rotation.set(0, 0, 0); if (B) { this.giro = B.giro; this.g.position.copy(this.pos); this.g.rotation.y = B.giro; this.caminhoDe = this.grupo.rotaDe(this.n); }
    this.modelo && !this.passo && this.tocar('parado', 0); this.cintura = this.solto && Math.random() < .4; this.ci = this.cab = 0;
  }
  // O que este soldado sabe do alvo: { p, fonte, t }. Só a própria visão dá o lugar certo; som, dor e aviso de colega dão uma área.
  aprender(p, fonte) {
    this.sabe = { p, fonte, t: this.grupo.relogio }; if (fonte === 'viu' || this.morto) return;
    if (this.estado === 'ronda') { this.estado = 'busca'; this.rota = []; this.t = 0; this.memoria = 5; } else if (this.estado === 'busca') this.memoria = Math.min(this.memoria, 5);
  }
  // guarda o recado para daqui a pouco; o que viu há instantes, ou ouviu agora mesmo, vale mais do que um palpite novo
  receber(p, fonte, erro, atraso) {
    const s = this.sabe, t = this.grupo.relogio; if (this.morto || this.recado || (s && t - s.t < (s.fonte === 'viu' ? 1.6 : .9))) return; this.recado = { p: aproximar(p, erro), fonte, em: t + atraso };
  }
  // devolve {t, zona, cabeca, lado}; lado 1 é a esquerda do soldado
  acerto(o, d, max) {
    if (this.morto || !this.modelo) return null; if (Math.abs(V(this.pos.x - o.x, 0, this.pos.z - o.z).cross(V(d.x, 0, d.z)).y) > 1.2) return null; let r = null; const B = this.ossos;
    const poe = (t, zona, c) => { if (t !== null && t < max && (!r || t < r.t)) { const l = this.g.worldToLocal(o.clone().addScaledVector(d, t)); r = { t, zona, cabeca: zona === 'cabeca', lado: Math.sign(l.x) || 1, quem: this }; } };
    if (!B) { for (const [y, q, z] of [[1.62, .17, 'cabeca'], [1.2, .3, 'peito'], [.85, .27, 'barriga'], [.4, .24, 'perna']]) { const p = V(this.pos.x, this.pos.y + y, this.pos.z); poe(capsula(o, d, p, p.clone().add(V(0, .01, 0)), q), z); } return r; }
    const P = n => B[n].getWorldPosition(V()), h = P('Head'), hq = B.Head.getWorldQuaternion(new T.Quaternion()); poe(capsula(o, d, h.clone().add(V(0, .06, .02).applyQuaternion(hq)), h.clone().add(V(0, .14, .02).applyQuaternion(hq)), .125), 'cabeca');
    const q = P('Hips'), c = P('Chest'), n = P('Neck'); poe(capsula(o, d, q, c, .165), 'barriga'); poe(capsula(o, d, c, c.clone().lerp(n, .55), .185), 'peito'); poe(capsula(o, d, n, h.clone().add(V(0, .02, 0)), .075), 'cabeca'); for (const [z, a, b, k] of PARTES) poe(capsula(o, d, P(a), P(b), k), z); return r;
  }
  ferir(d, de, dir, hit = {}) {
    if (this.morto) return false; const dano = d * (ZONAS[hit.zona] || 1); this.vida -= dano; if (this.sabe?.fonte !== 'viu' || this.grupo.relogio - this.sabe.t > 1) this.aprender(aproximar(de, .4 + this.pos.distanceTo(de) * .12), 'dor'); if (this.vida > 0) this.grupo.relatar(this.sabe.p, this); this.estado = this.estado === 'ronda' ? 'busca' : this.estado; this.memoria = Math.min(this.memoria, .5);
    if (this.vida <= 0) {
      this.morto = .001; this.poca = 1.6; if (!this.ossos) { this.acoes.morte && this.tocar('morte', .08); return true; }
      const costas = dir.x * Math.sin(this.giro) + dir.z * Math.cos(this.giro) > .35, vel = this.vel.length(), tipo = this.forcaQueda || escolher({ cabeca: hit.cabeca, zona: hit.zona, costas, vel, dano: d }); this.queda = new Queda(this, tipo, dir, hit.lado || 1, 1 + Math.min(1.2, d / 110)); return true;
    }
    if (this.ossos) { this.trop.levou(dir, dano, hit.zona, hit.lado || (Math.random() < .5 ? 1 : -1), this.vel); this.susto = 1; this.ladoDor = hit.lado || 0; this.reacao = Math.max(this.reacao, .16); this.rajada = Math.min(this.rajada, 1); } else if (this.dor <= 0) { this.dor = .35; this.atual = null; this.mix.stopAllAction(); this.tocar('dor', 0); }
    this.semCob = 0; if (this.vida < 45 && !this.cob && !this.recua && Math.random() < .5) { this.recua = 2.6; this.rota = []; } return false;
  }
  tick(dt, jogador) {
    if (!this.modelo) return;
    if (this.queda || this.corpo) {
      this.morto += dt; if (this.queda) { const c = this.queda.passo(dt); if (c) { this.corpo = c; this.queda = null; this.ev.caiu?.(this.pos); } } else this.corpo.passo(dt);
      const s = this.solta, a = this.arma.g, g = mapa.chao(a.position.x, a.position.z, this.pos.y) + .035; if (s && a.position.y > g) { s.v.y -= 9.8 * dt; a.position.addScaledVector(s.v, dt); a.rotation.z = Math.min(1.5, a.rotation.z + s.w * dt); a.rotation.x *= Math.exp(-dt * 5); if (a.position.y <= g) { a.position.y = g; a.rotation.x = 0; a.rotation.z = 1.5; } }
      if (this.poca > 0 && this.corpo?.t > .9) { this.poca -= dt; const c = this.corpo.p[1]; if (Math.random() < dt * 9) this.ev.sangue(c.x + entre(-.08, .08), c.z + entre(-.08, .08), .1 + (1.6 - this.poca) * .13); }
      if (this.morto > 11 && !this.grupo.unico) { this.cena.attach(this.arma.g); this.arma.g.rotation.set(0, 0, 0); this.nascer(jogador.pos); } return;
    }
    if (this.morto) { this.morto += dt; this.mix.update(dt); if (!this.acoes.morte) this.g.rotation.x = -Math.min(1.5, this.morto * 4); if (this.morto > 7 && !this.grupo.unico) this.nascer(jogador.pos); return; }
    if (!this.passo) this.mix.update(dt);
    const antes = this.pos.clone(); this.aponta = false; this.andei = false; this.cede = Math.max(0, this.cede - dt); this.tonto = this.trop.passo(dt);
    if (this.trop.on) { this.andei = true; this.rumo?.copy(this.trop.v); this.pos.addScaledVector(this.trop.v, dt); colidir(this.pos, .3, antes); this.trop.bateu(this.pos.clone().sub(antes), dt); }
    if (this.grupo.rivais) jogador = this.escolherAlvo(dt); if (this.perigo?.b.fim) { this.perigo = null; this.rota = []; } const livre = !this.grupo.espera && !this.trop.on; if (this.cego > 0) this.tatear(dt); else if (this.perigo && livre && (this.perigo.espera -= dt) < 0) this.fugir(dt); else if (!jogador) this.descansar(dt); else if (livre) this.pensar(dt, jogador); if (!this.andei && !this.trop.on && !this.grupo.espera && this.grupo.amigo?.linha && this.naLinha()?.lado < .5) this.ir(dt, V(), 1.6); this.vel.lerp(this.pos.clone().sub(antes).divideScalar(dt).setY(0), 1 - Math.exp(-dt * 12)); if (!this.andei && this.rumo && !this.parou) { this.rumo.multiplyScalar(Math.exp(-dt * 13)); if (this.rumo.lengthSq() < .04) this.parou = true; else { this.pos.addScaledVector(this.rumo, dt); colidir(this.pos, .3); } } this.animar(dt); this.pisar(dt); this.baixo += ((this.abaixa && this.vel.length() < .25 ? (this.cob?.baixo ? 1.45 : 1) : this.cob?.baixo && this.vel.length() < 3 ? .5 : 0) - this.baixo) * (1 - Math.exp(-dt * 6));
    this.g.position.copy(this.pos); this.g.rotation.y = this.giro; if (this.g.visible || this.aponta || this.pos.distanceToSquared(mapa.camera || this.pos) < 64) this.postura(dt, this.aponta ? (this.cego > 0 ? this.chute : jogador?.olho) : null); else if (this.passo) this.passo.novo = true;
    if (this.vida < 100 && (this.gota += antes.distanceTo(this.pos)) > .55) { this.gota = 0; this.ev.sangue(this.pos.x + entre(-.1, .1), this.pos.z + entre(-.1, .1), entre(.02, .05)); }
  }
  // bandido correndo olha para trás de vez em quando, para o lado de onde vem o perigo
  espiar(dt, corre) {
    let quer = 0; const p = this.sabe?.p; if (this.solto && corre && !this.aponta) { if ((this.espia_ = (this.espia_ ?? entre(.6, 2)) - dt) < -.7) this.espia_ = entre(1.6, 4); if (this.espia_ < 0) { const a = p && this.estado !== 'ronda' ? volta(Math.atan2(p.x - this.pos.x, p.z - this.pos.z) - this.giro) : (this.n % 2 ? 1.5 : -1.5); quer = clamp(a, -1.7, 1.7); } }
    return this.cab = lerp(this.cab || 0, quer, 1 - Math.exp(-dt * 8));
  }
  // escolhe o passo pela velocidade real; de lado ou de costas, o quadril gira e o tronco continua mirando
  animar(dt) {
    if (this.passo) { this.tocou = this.passo.avanca(dt, this.vel, this.giro, this.estado !== 'ronda'); return; }
    const v = this.vel.length(); if (v < .25) { this.tocar('parado', .2); this.quadril = lerp(this.quadril, 0, .15); return; }
    let a = volta(Math.atan2(this.vel.x, this.vel.z) - this.giro), s = 1; if (Math.abs(a) > 1.75) { a = volta(a + Math.PI); s = -1; } this.quadril = lerp(this.quadril, clamp(a, -1.1, 1.1), .15);
    const passo = this.ossos && v < (this.atual === this.acoes.correr ? 2.2 : 2.8) ? 'andar' : 'correr', c = this.acoes[passo]; this.tocar(passo, .18); if (c) c.timeScale = s * v / (passo === 'andar' ? 1.35 : 3);
  }
  // som do passo no instante em que o pé toca o chão na animação
  pisar(dt) {
    this.desdePisada += dt; if (this.passo) { if (this.tocou && this.desdePisada > .17) { this.desdePisada = 0; this.ev.pisou?.(this.pos, clamp(this.vel.length() / 3, .3, 1.25), this); } return; } const a = this.atual, v = this.vel.length(); if (!a || v < .35 || a === this.acoes.parado) { this.pisando = null; return; }
    const corre = a === this.acoes.correr, k = Math.floor((a.time / a.getClip().duration - (corre ? .375 : .30)) * 2 + 2) % 2, novo = this.pisando === a && k !== this.pisada; this.pisando = a; this.pisada = k;
    if (novo && this.desdePisada > .17) { this.desdePisada = 0; this.ev.pisou?.(this.pos, clamp(v / 3, .3, 1.25), this); }
  }
  // colega na linha de tiro do jogador: devolve de que lado da linha ele está e a direção de sair dela
  naLinha() {
    const a = this.grupo.amigo; if (!a?.linha || a.morto) return null; const x = this.pos.x - a.pos.x, z = this.pos.z - a.pos.z, fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw), frente = x * fx + z * fz; if (frente < .25 || frente > 7 || Math.abs(this.pos.y - a.pos.y) > 2.5) return null;
    const lado = x * -fz + z * fx, s = Math.sign(lado) || (this.n % 2 ? 1 : -1); if (Math.abs(lado) > 1.1 || !visivel(a.olho, this.olho)) return null; return { lado: Math.abs(lado), fora: V(-fz * s, 0, fx * s) };
  }
  // fora da linha, espera em vez de cruzar; dentro dela, abre para o lado. Passados 3 s, atravessa assim mesmo para não travar ninguém
  darPassagem(dt, d, v) {
    const L = this.cede < 3 && this.naLinha(); if (!L) return null; if ((this.cede += dt * 2) >= 3) { this.cede = 5; return null; }
    const q = d.clone().setY(0); if (q.lengthSq() > 1e-8) q.normalize(); const p = q.dot(L.fora); if (L.lado < .5) { q.addScaledVector(L.fora, .8 - Math.min(p, 0)); return [q, Math.max(v, 2.2)]; }
    if (p < -.05) { q.addScaledVector(L.fora, -p); this.espera = true; return [q, v * q.length()]; } return null;
  }
  ir(dt, d, v) {
    const c = this.grupo.amigo && this.darPassagem(dt, d, v); if (c) [d, v] = c;
    const R = this.rumo ??= V(); if (this.parou) { R.set(0, 0, 0); this.parou = false; } this.andei = true;
    const q = d.clone().setY(0); if (q.lengthSq() < 1e-8) return; q.normalize().multiplyScalar(v).sub(R); const l = q.length(), m = 11 * dt; if (l > m) q.multiplyScalar(m / l); R.add(q);
    const x = this.pos.x, z = this.pos.z, de = this.pos.clone(); this.pos.addScaledVector(R, dt); colidir(this.pos, .3, de);
    // bateu de raspão: o embalo passa a seguir a parede em vez de insistir contra ela
    const vx = (this.pos.x - x) / dt, vz = (this.pos.z - z) / dt; if (Math.hypot(vx - R.x, vz - R.z) > .25) { R.x += (vx - R.x) * .5; R.z += (vz - R.z) * .5; }
  }
  // ponto alguns palmos à frente na rota: a curva sai redonda e o passo não para em cada ponto
  mira_(adiante) {
    const R = this.rota, dd = q => Math.hypot(q.x - this.pos.x, q.z - this.pos.z); while (R.length > 1 && (dd(R[0]) < .34 || dd(R[1]) < dd(R[0]))) R.shift(); if (R.length === 1 && dd(R[0]) < .22) { R.shift(); return null; }
    if (!R.length) return null; let i = 0, l = dd(R[0]); while (i < R.length - 1 && l < adiante) { l += Math.hypot(R[i + 1].x - R[i].x, R[i + 1].z - R[i].z); i++; } while (i > 0 && !this.livreAte(R[i])) i--; return R[i];
  }
  livreAte(q) { const o = V(this.pos.x, this.pos.y + .7, this.pos.z), d = V(q.x - o.x, 0, q.z - o.z), l = d.length(); if (l < .05) return true; d.divideScalar(l); for (const k of [-.24, .24]) if (raio(V(o.x + d.z * k, o.y, o.z - d.x * k), d, l)) return false; return true; }
  virar(dt, a, v) { const e = volta(a - this.giro), q = clamp(e * 9, -v, v); this.wg = lerp(this.wg || 0, q, 1 - Math.exp(-dt * 22)); this.giro += Math.abs(this.wg * dt) > Math.abs(e) ? e : this.wg * dt; return Math.abs(e); }
  // segue a rota; olha para onde vai, ou para 'foco' se houver
  seguir(dt, v, foco) {
    const p = this.mira_(.8); if (!p) return false; const d = p.clone().sub(this.pos).setY(0);
    // empacou numa quina: vai para o ponto de ronda mais perto com passagem livre e refaz a rota de lá
    const m = this.marca ??= { p: this.pos.clone(), t: 0 }; if ((m.t += dt) > .9) { if (m.p.distanceTo(this.pos) < .08 && !this.espera) { const pe = V(this.pos.x, this.pos.y + .5, this.pos.z), s = mapa.ronda.filter(q => q.distanceTo(this.pos) > .6 && visivel(pe, V(q.x, q.y + .5, q.z))).sort((a, b) => a.distanceTo(this.pos) - b.distanceTo(this.pos))[0]; if (s) { this.rota = [s.clone()]; this.t = 1; } } m.t = 0; m.p.copy(this.pos); }
    this.espera = false;
    if (this.grupo.rivais) {
      foco ??= this.rota[Math.min(Math.round(2.5 / mapa.cel), this.rota.length - 1)]; const l = d.length() || 1; let k = 1;
      // atrás de um colega: acompanha o passo dele, sem alternar entre correr e frear
      for (const e of this.grupo.a) { if (e === this || e.morto || e.n > this.n || (e.rumo && e.rumo.dot(d) < -.2)) continue; const q = e.pos.clone().sub(this.pos).setY(0), g = q.length(); if (g < 2.2 && g > .01 && q.dot(d) / g / l > .5) k = Math.min(k, clamp((g - .8) / 1.4, 0, 1)); }
      this.folga = lerp(this.folga ?? 1, k, 1 - Math.exp(-dt * 5)); v *= this.folga; if (this.folga < .15) { v = 0; this.espera = true; }
    }
    // chega devagar ao fim da rota
    if (this.rota.length < 3 && !(this.trecho < (this.caminhoDe?.length || 0) - 1)) v = Math.min(v, .5 + d.length() * 3.2);
    this.ir(dt, d, v); const f = foco && Math.hypot(foco.x - this.pos.x, foco.z - this.pos.z) > .55 ? foco.clone().sub(this.pos) : d; if (Math.hypot(f.x, f.z) > .12) this.virar(dt, Math.atan2(f.x, f.z), 7); return true;
  }
  disparar(dt, alvo, jogador, certeza) {
    const N = this.grupo.nivel, D = this.arma?.def, lon = V(this.pos.x, this.pos.y + 1.5, this.pos.z), dist = lon.distanceTo(alvo), dir = alvo.clone().sub(lon).normalize();
    if ((this.reacao -= dt) > 0 || (this.tiro -= dt) > 0) return; if ((this.grupo.amigo && !this.grupo.amigo.morto ? [...this.grupo.a, this.grupo.amigo] : this.grupo.a).some(e => e !== this && !e.morto && capsula(lon, dir, V(e.pos.x, e.pos.y + .3, e.pos.z), V(e.pos.x, e.pos.y + 1.7, e.pos.z), .38) !== null && e.pos.distanceTo(this.pos) < dist)) { this.tiro = .2; this.mov = 0; return; }
    this.tiro = D ? Math.max(D.auto ? .075 : .17, D.cad) : .12; this.acoes.atirar?.reset().play(); this.rec = 1; this.nesta = (this.nesta || 0) + 1; if (--this.rajada <= 0) { this.nesta = 0; this.cintura = this.solto && !this.cob && dist < 9 && Math.random() < .45; this.rajada = dist < 7 ? 4 + (Math.random() * 5 | 0) : 2 + (Math.random() * 4 | 0); this.tiro = entre(.28, .75) * N.pausa; }
    if (this.ossos && --this.pente <= 0) { this.recarrega = 2.2; this.ev.recarregou?.(this.pos); }
    const chance = certeza ? clamp((.165 - dist * .0045 - (jogador.vel > 1 ? .04 : 0) - (jogador.agachado ? .022 : 0) - Math.abs(jogador.inclina) * .034 - this.vel.length() * .016 - Math.min(.045, this.nesta * .008)) * N.mira / Math.sqrt(Math.max(1, D?.coice || 1)), .018, .2) : 0;
    const boca = V(this.pos.x, this.pos.y + 1.35, this.pos.z).addScaledVector(dir, .75); if (this.ossos) { this.arma.g.updateWorldMatrix(true, false); this.arma.g.localToWorld(boca.copy(this.arma.boca)); } const ok = Math.random() < chance;
    const fim = alvo.clone(); if (!ok) fim.add(V(entre(-.8, .8), entre(-.3, .7), entre(-.8, .8))).addScaledVector(dir, 8); const d = fim.clone().sub(boca).normalize(), h = raio(boca, d, 60), zona = ok ? sortearZona(visivel(lon, V(alvo.x, jogador.pos.y + .75, alvo.z))) : null; this.ev.atirou(boca, d, ok ? null : h, ok, ok ? (D?.dano || 35) * ZONAS[zona] : 0, D?.voz, jogador.quem, zona, this);
  }
  pensar(dt, jogador) {
    if ((this.dor -= dt) > 0) return; const G = this.grupo, N = G.nivel; this.t -= dt; this.abaixa = false; if (this.recarrega > 0 && (this.recarrega -= dt) <= 0) this.pente = this.arma.def.pente;
    const olho = this.olho, alvo = jogador.olho, dist = olho.distanceTo(alvo), dir = alvo.clone().sub(olho).setY(0).normalize(), frente = V(Math.sin(this.giro), 0, Math.cos(this.giro));
    const ve = !jogador.morto && !this.grupo.calma && dist < 36 && (this.estado !== 'ronda' || frente.dot(dir) > .15 || dist < 3) && enxerga(olho, alvo);
    if (jogador.morto && this.estado !== 'ronda') { this.estado = 'ronda'; this.rota = []; this.pausa = entre(1, 3); }
    for (const e of G.a) if (e !== this && !e.morto) { const s = this.pos.clone().sub(e.pos).setY(0), l = s.length(); const junto = this.rumo && e.rumo && this.rumo.dot(e.rumo) < -.2 ? .34 : this.grupo.rivais ? .55 : .8; if (l < junto && l > .01) { this.pos.addScaledVector(s.divideScalar(l), (junto - l) * Math.min(1, dt * 6)); colidir(this.pos, .3); } }
    if (ve) { if (this.estado !== 'ataque') { this.estado = 'ataque'; this.reacao = entre(.28, .5) * N.reacao * (this.memoria < 3 ? .5 : 1); this.rajada = 4; this.nesta = 0; this.mov = 0; } this.memoria = 0; this.aprender(jogador.pos.clone(), 'viu'); G.relatar(jogador.pos, this); } else this.memoria += dt;
    if (ve && !this.posto && !this.cob && dist > 4.5 && this.reacao < .12 && (this.semCob -= dt) <= 0) { this.semCob = entre(1.4, 2.4); if (this.vida < 60 || Math.random() < PROTEGE[this.papel]) this.buscarAbrigo(jogador.pos, 2 + (Math.random() * 2 | 0)); }
    if (this.cob && this.proteger(dt, jogador, ve, dist)) return;
    // ferido: volta para trás de alguma coisa antes de continuar
    if (this.recua > 0) {
      this.recua -= dt; if (!this.rota.length && ve) { const seguro = mapa.ronda.filter(p => !visivel(alvo, V(p.x, p.y + 1.4, p.z))).sort((a, b) => a.distanceTo(this.pos) - b.distanceTo(this.pos))[0]; if (seguro) this.rota = caminho(this.pos, seguro); }
      if (this.rota.length) { if (ve) { this.aponta = this.virar(dt, Math.atan2(dir.x, dir.z), 9) < .3; if (this.aponta && this.recarrega <= 0) this.disparar(dt, alvo, jogador, true); this.seguirDe(dt, 2.3); } else this.seguir(dt, 3.4); return; } this.recua = -1;
    }
    if (ve) {
      this.rota = []; this.olha = 0; const erro = this.virar(dt, Math.atan2(dir.x, dir.z), 9); this.aponta = true;
      // continua se mexendo enquanto atira: passos de lado, pressão ou posição baixa
      if ((this.mov -= dt) <= 0) { this.mov = entre(.6, 1.5); const lado = k => { const h = raio(V(this.pos.x, this.pos.y + .9, this.pos.z), V(dir.z * k, 0, -dir.x * k), 1.6); return h ? h.t : 1.6; }, la = lado(1), lb = lado(-1), beco = la + lb < 2.3, L = V(dir.z, 0, -dir.x).multiplyScalar(la + Math.random() * .6 > lb + .3 ? 1 : -1), perto = this.papel === 'avanca' ? 4 : this.papel === 'flanco' ? 6 : 10; this.para = this.papel === 'fixa' ? Math.random() < .6   : Math.random() < (beco ? .45 : .18); if (beco) L.multiplyScalar(.12); this.passoD = L.multiplyScalar(this.papel === 'flanco' ? 1 : .7).addScaledVector(dir, dist > perto ? (this.papel === 'avanca' ? 1.1 : .6) : dist < (beco ? 4 : 2.5) ? -1 : 0); if (this.passoD.lengthSq() < .1) this.para = true; else this.passoD.normalize(); if (beco) this.mov += .7; this.vAnda = this.papel === 'avanca' && dist > 9 ? 2.4 : entre(1.4, 2); }
      if (this.recarrega > 0 && !this.para) { this.passoD.addScaledVector(dir, -dt).normalize(); } if (!this.para && raio(V(this.pos.x, this.pos.y + .9, this.pos.z), this.passoD, .7)) { this.passoD.negate(); this.mov = Math.min(this.mov, .5); if (raio(V(this.pos.x, this.pos.y + .9, this.pos.z), this.passoD, .7)) this.para = true; }
      if (!this.para) this.ir(dt, this.passoD, this.vAnda); else this.abaixa = dist > 6 || this.recarrega > 0; if (this.recarrega <= 0 && erro < .16) this.disparar(dt, alvo, jogador, true); return;
    }
    if (this.estado === 'ataque') { this.estado = 'busca'; this.rota = []; this.t = this.papel === 'fixa' ? entre(1.4, 2.6) : .15; }
    if (this.estado === 'busca' && this.sabe) {
      const vis = this.sabe.p;
      // vigia de refém não abandona o cômodo: abaixa e espera de frente para o barulho
      if (this.posto && this.memoria > 2.6) { if (this.pos.distanceTo(this.posto) > 1.2) { if (!this.rota.length) this.rota = caminho(this.pos, this.posto); this.seguir(dt, 2.4); } else { this.rota = []; this.abaixa = true; this.virar(dt, Math.atan2(vis.x - this.pos.x, vis.z - this.pos.z) + Math.sin(performance.now() / 1300 + this.n) * .5, 4); if (this.memoria > 22) { this.estado = 'ronda'; this.pausa = 1; } } return; }
      if (this.recarrega > 0 && !this.rota.length) { this.abaixa = true; return; }
      // quem segura a posição continua atirando onde viu o jogador pela última vez
      if (this.papel === 'fixa' && this.memoria < 2.6) { const p = V(vis.x, vis.y + 1.35, vis.z), d = p.clone().sub(olho), h = raio(olho, d.clone().normalize(), 3); this.abaixa = true; if (this.virar(dt, Math.atan2(d.x, d.z), 7) < .2 && !h) { this.aponta = true; this.disparar(dt, p, jogador, false); } return; }
      // em equipe: um segura o ângulo atrás de abrigo, outro avança devagar e outro dá a volta por fora de onde o contato começou
      if (G.rivais && this.papel === 'fixa' && this.t < 0 && !this.rota.length && this.memoria < 6.5 && this.pos.distanceTo(vis) < 22 && this.buscarAbrigo(vis, 2)) return;
      if (this.t < 0 && !this.rota.length) { const q = G.quemViu, volta_ = G.rivais && this.papel === 'flanco' && q && q !== this && !q.morto ? caminho(this.pos, vis, { p: q.pos, r: Math.min(6, q.pos.distanceTo(vis) - 2) }) : []; this.rota = volta_.length ? volta_ : caminho(this.pos, this.destino(vis)); this.t = 1.2; }
      const longe = this.pos.distanceTo(vis), v = G.rivais ? (longe > 15 ? 3.7 : longe > 7 ? 2.7 : 1.7) : longe > 6 ? 3.7 : longe > 3.5 ? 2.5 : 1.7;
      if (!this.seguir(dt, v, longe < (G.rivais ? 9 : 5) ? V(vis.x, 0, vis.z) : null) && this.t < 0) { if (this.memoria > (G.rivais ? 7 : 14) * N.memoria) { this.estado = 'ronda'; this.pausa = G.rivais ? .3 : 1; if (G.rivais) { this.caminhoDe = [this.procurar()]; this.trecho = 0; } } else { this.olha = Math.sin(performance.now() / 380 + this.n) * .5; this.rota = caminho(this.pos, [...mapa.ronda].sort((a, b) => a.distanceTo(vis) - b.distanceTo(vis))[(this.n + (this.memoria | 0)) % 4]); this.t = .7; } } else if (this.rota.length) this.olha = 0;
      return;
    }
    if (this.caminhoDe || this.grupo.segue === this) return this.avancar(dt);
    if (!this.rota.length) { this.giro += Math.sin(performance.now() / 900 + this.n * 2) * dt * .8; if ((this.pausa -= dt) < 0) { this.rota = caminho(this.pos, sorteia(this.posto ? mapa.ronda.filter(p => p.distanceTo(this.posto) < 3.6) : mapa.ronda)); this.pausa = entre(.6, 2); } return; }
    this.seguir(dt, 1.35);
  }
  // granada de luz: sem enxergar, abaixa e espera passar, ou atira para onde lembra. Ninguém mira nesse estado
  cegar(k) { this.cego = Math.max(this.cego, 1 + 3 * k); this.susto = 1; this.cob = null; this.rota = []; this.recua = 0; this.reacao = .5; const s = this.sabe?.p, a = this.giro + entre(-.7, .7); this.atiraCego = !!this.arma?.def && Math.random() < .35; this.chute = s && Math.random() < .7 ? V(s.x + entre(-2, 2), s.y + entre(.9, 1.8), s.z + entre(-2, 2)) : V(this.pos.x + Math.sin(a) * 8, this.pos.y + entre(1, 1.8), this.pos.z + Math.cos(a) * 8); }
  tatear(dt) {
    this.cego -= dt; this.memoria += dt; this.susto = Math.max(this.susto, .75 * Math.min(1, this.cego)); if (this.recarrega > 0 && (this.recarrega -= dt) <= 0) this.pente = this.arma.def.pente; if (this.trop.on || this.grupo.espera) return; const c = this.chute;
    if (this.atiraCego && this.recarrega <= 0) { this.virar(dt, Math.atan2(c.x - this.pos.x, c.z - this.pos.z), 5); this.aponta = true; this.disparar(dt, V(c.x + entre(-1.2, 1.2), c.y + entre(-.4, .4), c.z + entre(-1.2, 1.2)), { pos: this.pos, vel: 0, inclina: 0, quem: this }, false); }
    else { this.abaixa = this.cego < 2.6; if (!this.abaixa) this.ir(dt, V(-Math.sin(this.giro + .5), 0, -Math.cos(this.giro + .5)), .9); }
  }
  // granada no chão: corre para longe e para trás de alguma coisa; sem saída, se afasta e abaixa
  fugir(dt) {
    const P = this.perigo, p = P.b.p, d = this.pos.distanceTo(p), o = V(p.x, p.y + .3, p.z); this.cob = null; this.recua = 0; if (this.recarrega > 0) this.recarrega -= dt; if (this.recarrega <= 0 && this.pente <= 0) this.pente = this.arma?.def.pente || 30;
    if (!P.vai) { P.vai = true; const fora = this.pos.clone().sub(p).setY(0).normalize(), c = mapa.ronda.filter(q => q.distanceTo(p) > 5.5 && q.distanceTo(this.pos) < 15).map(q => { const u = q.clone().sub(this.pos).setY(0), l = u.length(); return { q, n: l + (visivel(o, V(q.x, q.y + 1, q.z)) ? 6 : 0) - u.dot(fora) / (l || 1) * 5 }; }).sort((a, b) => a.n - b.n)[0]; this.rota = c ? caminho(this.pos, c.q) : []; }
    const tapado = !visivel(o, V(this.pos.x, this.pos.y + 1, this.pos.z)); if (d > 10 || (tapado && d > 3.5)) { this.abaixa = true; return; } if (this.rota.length && this.seguir(dt, 4.3)) return;
    if (P.b.t < .5) { this.abaixa = true; return; } const f = this.pos.clone().sub(p).setY(0); this.ir(dt, f, 4.2); this.virar(dt, Math.atan2(f.x, f.z), 8);
  }
  get olho() { return V(this.pos.x, this.pos.y + 1.55 - .34 * this.baixo, this.pos.z); }
  // o que os outros soldados precisam saber para mirar neste
  get comoAlvo() { const e = this; return this._alvo ??= { quem: e, get pos() { return e.pos; }, get olho() { return e.olho; }, get vel() { return e.vel.length(); }, get morto() { return e.morto; }, get agachado() { return e.abaixa; }, inclina: 0 }; }
  // dois times: o rival visível mais perto; sem ninguém à vista, fica no último
  escolherAlvo(dt) {
    if (this.alvo && !this.alvo.morto && (this.troca -= dt) > 0) return this.alvo; this.troca = entre(.2, .32); let m = null, md = 1e9; const o = this.olho;
    for (const r of this.grupo.rivais()) { if (r.morto) continue; const d = o.distanceTo(r.olho) - (r === this.alvo ? 1.5 : 0); if (d < md && d < 40 && enxerga(o, r.olho)) { md = d; m = r; } }
    return this.alvo = m || (this.alvo && !this.alvo.morto ? this.alvo : this.grupo.rivais().find(r => !r.morto)) || null;
  }
  // rodada decidida: abaixa a arma, para e olha em volta
  descansar(dt) { this.alvo = this.cob = null; this.rota = []; this.estado = 'ronda'; this.abaixa = false; this.recua = 0; this.olha = Math.sin(performance.now() / 1100 + this.n * 2) * .5; }
  // vai direto até p, sem a grade; devolve se chegou
  passar(dt, p, v) { const d = p.clone().sub(this.pos).setY(0); if (d.length() < .16) return true; this.ir(dt, d, Math.min(v, d.length() * 9)); return false; }
  // troca de tiro com abrigo: corre para trás de algo, espera ou recarrega, sai para atirar e volta. Devolve false quando desiste.
  proteger(dt, jogador, ve, dist) {
    const C = this.cob, N = this.grupo.nivel, alvo = jogador.olho; if (ve) C.visto.copy(jogador.pos); C.t -= dt; C.vida -= dt;
    if ((ve && dist < 3.6) || C.vida < 0 || (C.fase === 'vai' && C.t < 0) || this.memoria > 8) { this.cob = null; this.rota = []; this.semCob = entre(1, 2); return false; }
    const m = V(C.visto.x, C.visto.y + 1.4, C.visto.z), q = C.fase === 'vai' && this.rota.length ? this.mira_(.7) || C.esconde : null, foge = q && Math.abs(volta(Math.atan2(q.x - this.pos.x, q.z - this.pos.z) - Math.atan2(m.x - this.pos.x, m.z - this.pos.z))) > .9 && this.pos.distanceTo(C.esconde) > 1.4, erro = foge ? 9 : this.virar(dt, Math.atan2(m.x - this.pos.x, m.z - this.pos.z), 9), atira = () => { this.aponta = erro < .5; if (erro < .16 && this.recarrega <= 0) { if (ve) this.disparar(dt, alvo, jogador, true); else if (this.memoria < 2.2) this.disparar(dt, m, jogador, false); } }; this.olha = 0;
    if (C.fase === 'vai') { if (this.rota.length) { if (foge) this.seguir(dt, 3.6); else { if (ve) atira(); this.seguirDe(dt, 2.6); } } else if (this.passar(dt, C.esconde, 2.6)) { C.fase = 'dentro'; C.t = entre(.35, 1.2) * N.pausa; } return true; }
    if (C.fase === 'dentro') {
      this.abaixa = C.baixo || this.recarrega > 0; if (this.ossos && this.recarrega <= 0 && this.pente < this.arma.def.pente * .4) { this.recarrega = 2.2; this.ev.recarregou?.(this.pos); }
      if (ve && !(C.baixo && this.baixo < .8)) { C.exposto = (C.exposto || 0) + dt; atira(); if (C.exposto > .7) { this.cob = null; this.semCob = 0; } } else if (C.t < 0 && this.recarrega <= 0) { C.fase = 'sai'; C.t = entre(.9, 2); } return true;
    }
    if (C.fase === 'sai') { this.passar(dt, C.espia, 1.9); atira(); if (C.t < 0 || this.recarrega > 0) C.fase = 'volta'; return true; }
    if (this.passar(dt, C.esconde, 2.7)) { C.fase = 'dentro'; C.t = entre(.4, 1.4) * N.pausa; if (--C.n <= 0) { this.cob = null; this.semCob = entre(2.5, 4); if (this.papel === 'fixa' && !ve) this.papel = 'avanca'; } } else if (ve) atira(); return true;
  }
  buscarAbrigo(p, n) {
    const a = abrigo(this.pos, V(p.x, p.y + 1.5, p.z), this.grupo.a.filter(e => e !== this && !e.morto).map(e => e.cob?.esconde || e.pos)); if (!a) return false;
    this.cob = { ...a, fase: 'vai', t: 4, vida: 16, n, visto: V(p.x, p.y, p.z) }; this.rota = caminho(this.pos, a.esconde); return true;
  }
  // sem contato: um acompanha o jogador, os outros sobem pela rota que receberam
  avancar(dt) {
    const G = this.grupo, a = G.amigo; this.olha = Math.sin(performance.now() / 700 + this.n * 2) * .35;
    if (G.segue === this && a && !a.morto) {
      const d = this.pos.distanceTo(a.pos); this.t -= dt; if (d > 3.2 && this.t < 0) { this.rota = caminho(this.pos, a.pos); this.rota.splice(-Math.round(1.5 / mapa.cel)); this.t = .5; }
      if (d < 2.2) this.rota = []; if (!this.seguir(dt, d > 7 ? 3.9 : clamp(a.vel + .3, 1.6, 3.4))) this.virar(dt, a.yaw + Math.PI + Math.sin(performance.now() / 1700 + this.n) * .8, 3); return;
    }
    const R = this.caminhoDe; if (!R) { this.caminhoDe = G.rotaDe(this.n); return; }
    // emenda o próximo trecho antes de acabar este
    if (this.rota.length && this.rota.length < Math.ceil(1.1 / mapa.cel) && this.trecho < R.length - 1 && this.pos.distanceTo(R[this.trecho]) < 1.2) { const c = caminho(this.pos, R[this.trecho + 1]); if (c.length) { this.trecho++; this.rota = c; } }
    if (!this.rota.length) {
      if ((this.pausa -= dt) > 0) { this.abaixa = this.pausa > .8; this.virar(dt, this.giro + Math.sin(performance.now() / 600 + this.n) * .3, 2); return; }
      if (this.trecho >= R.length) { const q = this.procurar(); this.rota = caminho(this.pos, q); this.caminhoDe = [q]; this.trecho = 0; return; }
      if (this.pos.distanceTo(R[this.trecho]) < 1.2) { this.trecho++; if (Math.random() < (R.length > 12 ? .1 : .3)) { this.pausa = entre(.9, 2); return; } if (this.trecho >= R.length) return this.avancar(dt); } this.rota = caminho(this.pos, R[this.trecho]); if (!this.rota.length) this.trecho++;
    }
    this.andou += dt * 3.6; this.seguir(dt, this.andou < (G.base?.corre || 26) ? 3.6 : 2.5);
  }
  // fim da rota sem ninguém: em vez de vagar pelo morro, vai na direção de onde ainda há rival
  procurar() { const v = (this.grupo.rivais?.() || []).filter(r => !r.morto), r = v.length && sorteia(v), q = r && [...mapa.ronda].filter(p => { const d = p.distanceTo(r.pos); return d > 4 && d < 18; }); return sorteia(q?.length ? q : mapa.ronda); }
  seguirDe(dt, v) { const p = this.mira_(.7); if (p) this.ir(dt, p.clone().sub(this.pos), v); }
  // flanqueador contorna: ponto perto do jogador, visto por outro ângulo
  destino(vis) {
    if (this.papel !== 'flanco') return vis; const a0 = Math.atan2(this.pos.x - vis.x, this.pos.z - vis.z), op = mapa.ronda.filter(p => { const d = p.distanceTo(vis); return d > 2 && d < 10; }).map(p => ({ p, a: Math.abs(volta(Math.atan2(p.x - vis.x, p.z - vis.z) - a0)) })).sort((a, b) => b.a - a.a); return this.pos.distanceTo(vis) > 4 && op[0] && op[0].a > .7 ? op[0].p : vis;
  }
}

// Dois times: 'rivais' devolve os alvos, 'base' é onde nasce, 'amigo' é o jogador (só no time dele) e 'segue' quem o acompanha.
export class Esquadra {
  constructor(cena, eventos) { this.cena = cena; this.ev = eventos; this.a = []; this.gente = []; this.arsenal = []; this.escolha = -1; this.nivel = NIVEIS.soldado; this.relogio = 0; this.rivais = this.base = this.amigo = this.segue = null; this.espera = false; this.sorte = 0; }
  rotaDe(n) {
    const r = Object.values(mapa.rotas || {}), B = this.base; if (!r.length) return null;
    // na favela cada um sai pela boca do seu lado da base (esquerda, meio, direita): assim ninguém cruza o caminho do colega na largada
    if (B && mapa.paredes) {
      const q = r.map(a => B.lado > 0 ? a : [...a].reverse()), k = this.sorte + n, s = [[0, 1, 0, 2, 1, 0], [1, 2, 0, 2, 1, 0], [0, 1, 0, 2, 2, 0]][this.sorte % 3][n % 6], c = B.vira < 0 ? 2 - s : s, op = q.filter(a => { const x = a[0].x - B.p.x; return (x < -2 ? 0 : x > 2 ? 2 : 1) === c; });
      if (op.length) return op[k % op.length];
    }
    const m = r.length / 2 | 0, faixa = [0, 1, 0, 2, 1, 2][n % 6], a = m > 2 ? r[((faixa + this.sorte) % m) * 2 + ((this.sorte >> 1) + (n > 2)) % 2] : r[(n + this.sorte) % r.length]; return this.base?.lado > 0 ? a : [...a].reverse(); }
  get primeiro() { return this.a[0]; }
  quantos(n, jogador) { while (this.a.length > n) { const e = this.a.pop(); e.g.removeFromParent(); e.arma?.g.removeFromParent(); } while (this.a.length < n) { const e = new Inimigo(this.cena, this.ev, this, this.a.length); this.a.push(e); if (this.enviado) e.trocar(this.enviado); e.nascer(jogador); } }
  enviar(gltf) { this.enviado = gltf; this.a.forEach(e => e.trocar(gltf)); }
  nascer(p) { this.quemViu = null; this.a.forEach(e => e.nascer(p)); }
  // som: dá para saber a direção, não o lugar; quanto mais longe e mais tapado, maior a área
  ouvir(p, raioS = 34) {
    this.calma = false; const max = this.rivais ? Math.min(20, raioS) : raioS;
    for (const e of this.a) { const d = e.pos.distanceTo(p); if (e.morto || d > max) continue; e.receber(p, 'ouviu', (.8 + d * .2) * (visivel(e.olho, V(p.x, p.y + 1.4, p.z)) ? 1 : 1.35), entre(.1, .4)); }
  }
  // granada à vista ou caindo por perto: demora um instante para entender o que é
  granada(b) { for (const e of this.a) { if (e.morto || e.perigo || !e.modelo) continue; const d = e.pos.distanceTo(b.p); if (d < 11 && (d < 5 || visivel(e.olho, V(b.p.x, b.p.y + .1, b.p.z)))) e.perigo = { b, espera: entre(.3, .8) * this.nivel.reacao }; } }
  // quem viu avisa os outros, com a demora de falar e de entender
  relatar(p, quem) { this.quemViu = quem; for (const e of this.a) if (e !== quem && e.pos.distanceTo(p) < (this.rivais ? 18 : 34)) e.receber(p, 'aviso', 1.1, entre(.35, .8) * this.nivel.aviso); }
  acerto(o, d, max) { let r = null; for (const e of this.a) { const q = e.acerto(o, d, r ? r.t : max); if (q) r = q; } return r; }
  // na missão ninguém nota o jogador enquanto ele não sai do portão nem atira
  acerto(o, d, max) { let r = null; for (const e of this.a) { const q = e.acerto(o, d, r ? r.t : max); if (q) r = q; } return r; }
  // na missão ninguém nota o jogador enquanto ele não sai do portão nem atira
  tick(dt, j) {
    this.relogio += dt; for (const e of this.a) if (e.recado && this.relogio >= e.recado.em) { const r = e.recado; e.recado = null; if (!e.morto && !(e.estado === 'ataque' && e.memoria < .5)) e.aprender(r.p, r.fonte); }
    if (this.calma && j.pos.distanceTo(mapa.inicio) > 1.8) this.calma = false; if (j.vel > 2.6 && !j.morto && !this.amigo) this.ouvir(j.pos, 8); for (const e of this.a) e.tick(dt, j);
  }
}
