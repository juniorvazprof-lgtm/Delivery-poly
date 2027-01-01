// Granadas: flash, fumaça e a normal. Uma de cada por rodada. A mão esquerda pega, tira o pino e arremessa; o resto é física e quem está perto.
import * as T from 'three';
import { mapa, raio, visivel, nuvens, sonda } from './mundo.js';
import { ZONAS } from './inimigo.js';

const V = (x, y, z) => new T.Vector3(x, y, z), { clamp, lerp } = T.MathUtils, suave = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, U = Math.random, entre = (a, b) => a + U() * (b - a), R = .035;
// espoleta em segundos. A da normal corre desde que o pino sai: segurar demais explode na mão
export const TIPOS = { flash: { t: 1.9 }, fumaca: { t: 1.4 }, normal: { t: 4, cozinha: true } }, ORDEM = ['flash', 'fumaca', 'normal'];
const LONGE = 23;   // até onde o braço joga, em metros
const MATA = 4, FERE = 9, CEGA = 15, DURA = 20;

// ---------- modelos ----------
// tinta gasta: manchas, riscos até o metal e uma faixa de cor. Sem marca nem texto
function pintura(cor, faixa) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = cor; g.fillRect(0, 0, 256, 128); if (faixa) { g.fillStyle = faixa; g.fillRect(0, 34, 256, 13); }
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${U() < .6 ? '0,0,0' : '190,180,160'},${U() * .11})`; g.beginPath(); g.ellipse(U() * 256, U() * 128, 1 + U() * 12, 1 + U() * 6, U() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 46; i++) { g.strokeStyle = `rgba(170,168,160,${.15 + U() * .45})`; g.lineWidth = .4 + U() * .9; const x = U() * 256, y = U() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + entre(-14, 14), y + entre(-7, 7)); g.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; return t;
}
function modelos(preparar) {
  const mat = o => { const m = new T.MeshStandardMaterial(o); preparar(m); m.envMapIntensity = .6; return m; }, aco = mat({ color: 0x8b8a84, roughness: .42, metalness: .75 }), escuro = mat({ color: 0x24251f, roughness: .6, metalness: .3 });
  const torno = (pts, m, n = 22) => new T.Mesh(new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), n), m);
  const cabeca = (g, y, alca, r) => {
    const e = torno([[0, y + .021], [.0085, y + .021], [.0095, y + .017], [.0095, y + .006], [.012, y + .004], [.012, y], [0, y]], aco, 14); g.add(e);
    const a = new T.Group(), c = [[.002, y + .024], [r * .55, y + .022], [r + .006, y + .008], [r + .009, y - alca * .5], [r + .005, y - alca]]; for (let i = 0; i < c.length - 1; i++) { const [x0, y0] = c[i], [x1, y1] = c[i + 1], l = Math.hypot(x1 - x0, y1 - y0), q = new T.Mesh(new T.BoxGeometry(l + .002, .0018, .012), aco); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); q.rotation.z = Math.atan2(y1 - y0, x1 - x0); a.add(q); }
    const p = new T.Group(), anel = new T.Mesh(new T.TorusGeometry(.011, .0011, 6, 20), aco), pino = new T.Mesh(new T.CylinderGeometry(.0012, .0012, .026, 6).rotateX(Math.PI / 2), aco); pino.position.set(0, y + .014, 0); anel.position.set(-.004, y + .006, .016); anel.rotation.y = .5; p.add(anel, pino); g.add(a, p); g.pecas = { alca: a, pino: p };
  };
  const F = {
    normal() { const g = new T.Group(), p = []; for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 + i / 14 * Math.PI; p.push([Math.max(0, Math.cos(a) * .0318), Math.sin(a) * .0318]); } g.add(torno(p, mat({ map: pintura('#454b2e', '#6f6430'), roughness: .72, metalness: .12 }), 26)); const cinta = new T.Mesh(new T.TorusGeometry(.0318, .0009, 5, 30).rotateX(Math.PI / 2), escuro); g.add(cinta); cabeca(g, .0305, .05, .0318); return g; },
    flash() {
      const g = new T.Group(), m = mat({ map: pintura('#55584f', '#c9c7bb'), roughness: .6, metalness: .35 }); g.add(torno([[0, -.05], [.0205, -.05], [.0225, -.048], [.0225, -.038], [.0175, -.036], [.0175, .034], [.0225, .036], [.0225, .046], [.0205, .048], [0, .048]], m));
      const f = new T.InstancedMesh(new T.CircleGeometry(.0042, 10), escuro, 18), q = new T.Object3D(); for (let i = 0; i < 18; i++) { const a = (i % 6) / 6 * 6.283 + (i / 6 | 0) * .5, y = -.021 + (i / 6 | 0) * .021; q.position.set(Math.sin(a) * .0178, y, Math.cos(a) * .0178); q.rotation.set(0, a, 0); q.updateMatrix(); f.setMatrixAt(i, q.matrix); } g.add(f); cabeca(g, .048, .07, .0225); return g;
    },
    fumaca() { const g = new T.Group(); g.add(torno([[0, -.052], [.024, -.052], [.0262, -.0495], [.0252, -.047], [.0252, .043], [.0262, .0455], [.024, .048], [0, .048]], mat({ map: pintura('#7c8078', '#d9d8cf'), roughness: .66, metalness: .3 }))); for (const [x, z] of [[.014, 0], [-.014, 0], [0, .014], [0, -.014]]) { const o = new T.Mesh(new T.CircleGeometry(.0035, 8).rotateX(-Math.PI / 2), escuro); o.position.set(x, .0485, z); g.add(o); } cabeca(g, .048, .08, .0252); return g; }
  };
  return Object.fromEntries(ORDEM.map(k => [k, F[k]()]));
}

// ---------- fumaça ----------
// Um só desenho para todas as bolas de fumaça. Elas se espalham andando e batendo nas paredes: num beco a nuvem escorre pelo comprimento.
// São as mesmas bolas que tapam a visão dos bots (enxerga, em mundo.js).
const MAX = 44;
class Nuvem {
  constructor(cena) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    // rolos de fumaça: cada um claro em cima e escuro embaixo, os de fora menores e mais ralos
    for (let i = 0; i < 150; i++) { const a = U() * 6.283, d = (1 - i / 150 * .85) * 46 * Math.sqrt(.35 + U() * .65), x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = Math.min(62 - d, 5 + U() * 13), f = .16 + .2 * (1 - d / 50); if (r < 3) continue; const q = g.createRadialGradient(x, y - r * .35, r * .1, x, y, r), h = 215 + U() * 40 | 0, e = 95 + U() * 50 | 0; q.addColorStop(0, `rgba(${h},${h},${h},${f})`); q.addColorStop(.6, `rgba(${e},${e},${e},${f * .75})`); q.addColorStop(1, `rgba(${e},${e},${e},0)`); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
    const geo = new T.InstancedBufferGeometry(), b = new T.PlaneGeometry(2, 2); geo.index = b.index; geo.attributes = { position: b.attributes.position, uv: b.attributes.uv }; this.o = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); this.q = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); for (const a of [this.o, this.q]) a.setUsage(T.DynamicDrawUsage); geo.setAttribute('onde', this.o); geo.setAttribute('jeito', this.q); geo.instanceCount = 1;
    this.m = new T.Mesh(geo, new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { mapa: { value: new T.CanvasTexture(c) }, ...sonda },
      // a bola é testada um pouco à frente do próprio centro: sem isso a parede e o chão cortavam a fumaça em linha reta
      vertexShader: `precision highp sampler3D;uniform sampler3D uSondaA;uniform vec3 uSMin,uSTam;uniform float uSTeto,uSonda,uSRel;attribute vec4 onde;attribute vec3 jeito;varying vec2 u;varying float al;varying vec3 luz;
      void main(){float c=cos(jeito.y),s=sin(jeito.y);vec2 k=mat2(c,s,-s,c)*position.xy;u=uv;vec3 w=onde.xyz;luz=vec3(.5);
      if(uSonda>0.){vec3 p=((w-uSMin)/uSTam).xzy;if(uSRel>0.)p.z=(w.y-textureLod(uSondaA,vec3(p.xy,.01),0.).a*uSRel-uSMin.y)/uSTam.y;vec3 a=textureLod(uSondaA,p,0.).rgb;luz=clamp(a*a*uSTeto*uSonda,vec3(.03),vec3(1.5));}
      luz*=mix(vec3(.60,.61,.62),vec3(.30,.255,.21),jeito.z)*(.84+.26*k.y)*(.84+.32*fract(jeito.z*91.));vec4 m=viewMatrix*vec4(w,1.);al=jeito.x*smoothstep(.25,1.7,-m.z);m.xy+=k*onde.w;gl_Position=projectionMatrix*m;vec4 f=projectionMatrix*vec4(0.,0.,min(m.z+onde.w*.5,-.06),1.);gl_Position.z=f.z/f.w*gl_Position.w;}`,
      fragmentShader: `#include <common>
      uniform sampler2D mapa;varying vec2 u;varying float al;varying vec3 luz;void main(){vec4 t=texture2D(mapa,u);float a=t.a*al;if(a<.004)discard;gl_FragColor=vec4(luz*(.42+.85*t.r),a);
      #include <colorspace_fragment>
      }` })); this.m.frustumCulled = false; this.m.renderOrder = 5; cena.add(this.m);
  }
  zera() { nuvens.length = 0; }
  // terra: 0 fumaça, 1 poeira de explosão
  solta(p, o) { if (nuvens.length >= MAX) nuvens.shift(); nuvens.push({ p: p.clone(), v: V(0, 0, 0), r: .2, a: 0, t: 0, giro: U() * 6.28, roda: entre(-.12, .12), cresce: 1, alfa: .8, terra: 0, ...o }); const n = nuvens[nuvens.length - 1]; n.terra = Math.min(.99, n.terra + U() * .011); }
  tick(dt) {
    for (let i = nuvens.length; i--;) {
      const n = nuvens[i]; n.t += dt; if (n.t > n.dura) { nuvens.splice(i, 1); continue; }
      const k = 1 - Math.exp(-n.t / n.cresce); n.r = lerp(.22, n.R, k); n.a = n.alfa * Math.min(1, n.t / .25) * Math.min(1, (n.dura - n.t) / (n.dura * n.some)); n.giro += n.roda * dt; n.v.multiplyScalar(Math.exp(-dt * n.freia)); const l = n.v.length() * dt;
      if (l > 1e-5) { const d = n.v.clone().normalize(), h = raio(n.p, d, l + .3); if (h) { n.v.addScaledVector(h.n, -1.7 * n.v.dot(h.n)); } else n.p.addScaledVector(d, l); const c = mapa.chao(n.p.x, n.p.z, n.p.y) + .35; if (n.p.y < c) n.p.y = lerp(n.p.y, c, .2); }
    }
  }
  // de trás para a frente, e quanto a câmera está dentro dela
  desenha(cam) {
    const g = this.m.geometry; if (!nuvens.length) { g.instanceCount = 1; this.q.setX(0, 0); this.o.setW(0, 0); if (this.tinha) this.q.needsUpdate = this.o.needsUpdate = true; this.tinha = false; return 0; }
    this.tinha = true; let s = 0; for (const n of nuvens) { n.d = n.p.distanceTo(cam); s += n.a * Math.max(0, 1 - n.d / (n.r * 1.05)); } nuvens.sort((a, b) => b.d - a.d);
    nuvens.forEach((n, i) => { this.o.setXYZW(i, n.p.x, n.p.y, n.p.z, n.r * 1.25); this.q.setXYZ(i, n.a, n.giro, n.terra); }); g.instanceCount = nuvens.length; this.o.needsUpdate = this.q.needsUpdate = true; return Math.min(1, s * .75);
  }
}

// ---------- arremesso e efeito ----------
// E: o que o jogo empresta (ver main.js): j, som, ouvido, orelha, clarao, estilhaco, queima, tremer, gente(), ferir(), partida, missao, inimigos
export class Granadas {
  constructor(cena, suporte, E, preparar) {
    this.E = E; this.cena = cena; this.nuvem = new Nuvem(cena); this.mod = modelos(preparar); this.naMao = new T.Group(); for (const k of ORDEM) this.naMao.add(this.mod[k]); this.naMao.visible = false; this.voa = []; this.q = new T.Quaternion(); this.p = V(0, 0, 0); this.tronco = 0; this.troncoV = 0; this.encher(true);
  }
  // um modelo de cada tipo fica na mão; no ar vão cópias
  encher() { this.tem = { flash: 1, fumaca: 1, normal: 1 }; this.tipo = 'flash'; for (const b of this.voa) this.cena.remove(b.g); this.voa = []; this.nuvem.zera(); this.recolhe(); this.k = 0; this.volta_ = 0; }
  recolhe() { this.fase = 'nada'; this.aperta = this.quer = false; this.ta = this.tp = 0; this.pavio = null; }
  get total() { return ORDEM.reduce((n, k) => n + this.tem[k], 0); }
  get ocupada() { return this.fase !== 'nada'; }
  get armada() { return this.fase === 'pino' || this.fase === 'lanca'; }
  // Toque: mostra a granada; outro toque com ela na mão troca. Segurar: tira o pino. Soltar: arremessa.
  apertar() {
    if (this.armada) return; if (!this.total) { this.E.som.manejo('pega'); return; } this.aperta = true; this.ta = 0; this.nova = this.fase === 'nada'; this.fase = 'mostra'; this.vista = 1.5; if (!this.tem[this.tipo]) this.proxima(); if (this.nova) this.E.som.manejo('pega');
  }
  soltar() {
    if (!this.aperta) return; this.aperta = false; if (this.fase === 'pino') this.quer = true; else if (this.fase === 'mostra') { if (this.ta >= .17) this.quer = !this.E.preso(); else if (!this.nova) this.proxima(); }
  }
  proxima() { const i = ORDEM.indexOf(this.tipo); for (let k = 1; k <= 3; k++) { const t = ORDEM[(i + k) % 3]; if (this.tem[t]) { if (t !== this.tipo) { this.tipo = t; this.k = Math.min(this.k, .45); this.E.som.manejo('pega'); } return; } } }
  // a mão que tomou um tiro fatal larga o que segurava
  cair() { if (this.fase === 'pino' && this.tp > .3) { this.largar(this.E.j.v.clone().add(V(0, .4, 0)), this.p.clone()); } this.recolhe(); }
  largar(v, p) {
    const k = this.tipo, g = this.mod[k].clone(true), s = this.E.suporte; const F = this.nomes(g); if (F.pino) F.pino.visible = false; if (F.alca) F.alca.visible = false; g.position.copy(s.localToWorld(p)); g.quaternion.copy(s.quaternion); this.cena.add(g); this.tem[k]--;
    const o = this.E.j.olho, d = g.position.clone().sub(o), l = d.length(), h = raio(o, d.divideScalar(l), l + .06); if (h) g.position.copy(o).addScaledVector(d, Math.max(0, h.t - .08));
    if (!TIPOS[k].cozinha) this.E.som.alavanca(); const b = { tipo: k, g, p: g.position.clone(), v, w: V(entre(-9, 9), entre(-6, 6), entre(-9, 9)), t: this.pavio ?? TIPOS[k].t, quica: 0, dono: 'eu' }; this.pavio = null; this.voa.push(b); return b;
  }
  nomes(g) { const o = this.mod[this.tipo], i = q => o.children.indexOf(q); return { pino: g.children[i(o.pecas.pino)], alca: g.children[i(o.pecas.alca)] }; }
  // a mão esquerda; devolve quanto ela está ocupada (0 a 1). p e q ficam no espaço do suporte
  mao(dt) {
    const E = this.E, j = E.j; if (j.morto) { if (this.ocupada) this.recolhe(); } else if (E.trava() && !this.armada) this.recolhe();
    if (E.semFim() && !this.total && this.voa.every(b => b.foi) && (this.volta_ += dt) > 6) { this.tem = { flash: 1, fumaca: 1, normal: 1 }; this.volta_ = 0; }
    const M = this.mod[this.tipo].pecas; let alvo = 0, tira = 0, arma = 0, joga = 0, segue = 0;
    if (this.fase === 'mostra') {
      alvo = 1; if (this.aperta || this.quer) { this.ta += dt; if (this.ta > .17 && this.k > .6 && !E.preso()) { this.fase = 'pino'; this.tp = 0; this.sons = 0; } } else if ((this.vista -= dt) < 0) this.fase = 'nada';
    }
    if (this.fase === 'pino') {
      alvo = 1; this.tp += dt; tira = Math.sin(clamp(this.tp / .3, 0, 1) * Math.PI); arma = suave((this.tp - .22) / .2); if (this.tp > .13 && !this.sons) { this.sons = 1; E.som.pino(); }
      if (this.tp > .36 && TIPOS[this.tipo].cozinha && this.pavio === null) { this.pavio = TIPOS[this.tipo].t; E.som.alavanca(); } if (this.pavio !== null && (this.pavio -= dt) <= 0) { const b = this.largar(V(0, 0, 0), this.p.clone()); b.t = 0; this.recolhe(); this.k = 0; return 0; }
      if (this.quer && this.tp > .42) { this.fase = 'lanca'; this.tl = 0; this.foi = false; E.som.manejo('pega'); }
    }
    if (this.fase === 'lanca') {
      alvo = this.foi && this.tl > .27 ? 0 : 1; this.tl += dt; joga = clamp(this.tl / .12, 0, 1) ** 1.6; segue = suave((this.tl - .12) / .2); arma = 1 - joga; if (this.pavio !== null) this.pavio -= dt;
      if (!this.foi && this.tl > .1) { this.foi = true; E.tremer(.5); this.largar(this.impulso(), this.p.clone()); }
      if (this.tl > .5) this.recolhe();
    }
    this.k += (alvo - this.k) * (1 - Math.exp(-dt * (alvo ? 13 : 10))); const k = this.k, b = 1 - k;
    this.naMao.visible = k > .02 && !(this.fase === 'lanca' && this.foi) && !(this.fase === 'nada' && !this.tem[this.tipo]) && !(this.fase === 'nada' && this.jogou); this.jogou = this.fase === 'lanca' ? this.foi : this.fase === 'nada' ? this.jogou : false;
    for (const q of ORDEM) this.mod[q].visible = q === this.tipo; M.pino.visible = !(this.fase === 'pino' && this.tp > .26) && this.fase !== 'lanca'; M.alca.visible = this.pavio === null;
    // pose da mão: mostra, tira o pino junto do peito, arma ao lado da cabeça, solta à frente e termina embaixo, cruzando o corpo
    const m = (1 - arma) * (1 - joga) * (1 - tira), mistura = (a, b, c, d, e) => a * m + b * tira * (1 - arma) * (1 - joga) + c * arma * (1 - joga) + (joga > 0 ? d * joga * (1 - segue) + e * joga * segue : 0);
    this.p.set(mistura(-.165, -.085, -.30, -.07, .10) - b * .1, mistura(-.055, -.105, .05, .09, -.30) - b * .36, mistura(-.36, -.33, -.20, -.52, -.40) + b * .06);
    this.q.setFromEuler(new T.Euler(mistura(.55, .3, 1.25, -.45, -1.2), mistura(.35, .1, .5, .15, -.35), mistura(-.12, -.57, .15, -.2, -.5) + b * .6, 'YXZ'));
    // o tronco gira para trás ao armar e vem com o braço: mexe a câmera e a arma (main.js)
    const quer = k * (arma - joga * (1 - segue) * 1.5); this.troncoV += ((quer - this.tronco) * 190 - this.troncoV * 21) * dt; this.tronco += this.troncoV * dt; return k;
  }
  // A granada cai onde a pessoa está olhando: acha o ponto no fim da visão e calcula o arco, curto e baixo de perto, alto de longe.
  // Olhando para o alto ou para além do alcance, vale a força toda do braço, sempre por cima.
  impulso() {
    const j = this.E.j, o = j.olho, d = V(-Math.sin(j.yaw) * Math.cos(j.pitch), Math.sin(j.pitch), -Math.cos(j.yaw) * Math.cos(j.pitch)), de = this.E.suporte.localToWorld(this.p.clone()), plano = Math.cos(j.pitch), h = raio(o, d, LONGE + 3); let t = h ? h.t - .12 : 1e9, piso = h?.mat === 'chao';
    for (let s = .6; s < Math.min(t, LONGE + 3); s += .25) { const x = o.x + d.x * s, y = o.y + d.y * s, z = o.z + d.z * s, c = mapa.chao(x, z, y); if (c > -50 && y < c && y > c - 1) { t = s; piso = true; break; } }
    if (t * plano < LONGE) { const rola = piso ? Math.min(2.2, .25 + t * plano * .13) : 0, q = o.clone().addScaledVector(d, Math.max(.3, t - rola / Math.max(.3, plano))); if (piso) q.y = o.y + d.y * t; const x = q.x - de.x, z = q.z - de.z, l = Math.hypot(x, z), T_ = clamp(.2 + l / 14.5, .3, 1.55), e = 1 + (U() - .5) * .03; return V(x / T_ * e, (q.y - de.y + R) / T_ + 4.9 * T_, z / T_ * e); }
    const a = Math.min(1.25, j.pitch + .42), f = 16.2; return V(d.x / plano * Math.cos(a) * f + j.v.x * .4, Math.sin(a) * f, d.z / plano * Math.cos(a) * f + j.v.z * .4);
  }
  // ---------- no ar e no chão ----------
  // piso debaixo da granada. Passou por cima de um muro ou caiu numa laje, onde não há piso medido: vale a altura do topo da parede que ela cruzou
  piso(b, de) {
    const { x, z } = b.p; if (mapa.dentro && !mapa.dentro(x, z)) {
      if (b.laje === undefined) { const d = V(x - de.x, 0, z - de.z), l = d.length(); b.laje = b.base ?? de.y; if (l > 1e-5) { d.divideScalar(l); const o = de.clone().addScaledVector(d, -.05); for (let k = 0; k < 40; k++, o.y -= .15) { const h = raio(o, d, l + .4); if (h && h.mat !== 'chao') { b.laje = o.y; break; } } } } return b.laje;
    }
    b.laje = undefined; const y = mapa.chao(x, z, -1e3); return y < -500 ? b.base ?? -1e3 : b.base = y;
  }
  mover(b, dt) {
    if (b.parada) return; b.v.y -= 9.8 * dt; const L = b.v.length() * dt, de = b.p.clone(); if (L > 1e-6) {
      const d = b.v.clone().normalize(), h = raio(b.p, d, L + R); if (h) { b.p.addScaledVector(d, Math.max(0, h.t - R)); this.bate(b, h.n, h.mat); } else b.p.addScaledVector(d, L);
    }
    const c = this.piso(b, de) + R, solto = b.laje === undefined; if (b.p.y < c + .002) {
      if (c - b.p.y > .4 && !b.preso) { b.p.copy(de); b.v.x *= -.3; b.v.z *= -.3; b.preso = true; } else {
        b.p.y = c; b.preso = false; const e = .07, n = !solto ? V(0, 1, 0) : V(mapa.chao(b.p.x - e, b.p.z, c) - mapa.chao(b.p.x + e, b.p.z, c), 2 * e, mapa.chao(b.p.x, b.p.z - e, c) - mapa.chao(b.p.x, b.p.z + e, c)); if (Math.abs(n.x) > .1 || Math.abs(n.z) > .1) n.set(0, 1, 0); n.normalize(); this.bate(b, n, 'chao');
        const at = mapa.piso(b.p.x, b.p.z) === 'grama' ? 7 : 3.4; b.v.x *= Math.exp(-dt * at); b.v.z *= Math.exp(-dt * at); if (b.v.lengthSq() < .05 && n.y > .985) { b.parada = true; b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.g.rotation.set(b.tipo === 'normal' ? .5 : Math.PI / 2, b.g.rotation.y, 0); b.p.y = c - (b.tipo === 'normal' ? .002 : .012); }
      }
    }
    b.g.rotation.x += b.w.x * dt; b.g.rotation.y += b.w.y * dt; b.g.rotation.z += b.w.z * dt; b.g.position.copy(b.p);
  }
  bate(b, n, mat) {
    const vn = b.v.dot(n); if (vn >= 0) return; const mole = mat === 'chao' ? mapa.piso(b.p.x, b.p.z) === 'grama' : ['papelao', 'espuma'].includes(mat), k = -vn; b.v.addScaledVector(n, k * (1 + (k < .7 ? 0 : mole ? .1 : .27))); const t = b.v.clone().addScaledVector(n, -b.v.dot(n)); if (k > .7) { b.v.addScaledVector(t, -.48); b.w.multiplyScalar(.55).add(V(t.z * 6, 0, -t.x * 6)); }
    if (k > .9 && (b.som ?? 9) > .05) { b.som = 0; const E = this.E, o = E.orelha(); E.som.lata(E.ouvido(b.p), Math.min(1, k / 5) * (mole ? .3 : 1), !visivel(o, b.p)); }
    if (mat === 'chao' && !b.quica++) this.avisar(b);
  }
  // cair no chão faz barulho: quem ouve olha; se for a normal, corre
  avisar(b) { const E = this.E; for (const G of E.grupos()) { if (b.tipo === 'normal') G.granada(b); else if (G !== E.amigos()) G.ouvir(b.p, 9); } }
  tick(dt) {
    for (const b of this.voa) {
      b.som = (b.som ?? 9) + dt; if (!b.parada) for (let i = 0; i < 3; i++) this.mover(b, dt / 3); b.t -= dt; if (b.tipo === 'normal' && b.quica && (b.av = (b.av || 0) - dt) < 0) { b.av = .3; this.avisar(b); }
      if (b.t <= 0 && !b.foi) { b.foi = true; this[b.tipo](b); if (b.tipo !== 'fumaca') { b.fim = true; this.cena.remove(b.g); } }
      if (b.foi && b.tipo === 'fumaca') this.soprar(b, dt);
    }
    this.voa = this.voa.filter(b => !b.fim); this.nuvem.tick(dt);
  }
  // quanto do corpo está exposto ao ponto: parede, muro e móvel protegem
  exposto(p, q) { const o = V(p.x, p.y + .12, p.z); return q.pontos.reduce((n, x) => n + visivel(o, x), 0) / q.pontos.length; }
  normal(b) {
    const E = this.E, p = b.p.clone(), alto = V(p.x, p.y + .25, p.z), d = p.distanceTo(E.orelha()), t = !visivel(E.orelha(), alto); E.som.explosao(E.ouvido(p), t, d); E.clarao(alto, 420, 1.5); E.queima(p); E.tremer(clamp(1.25 - d / 20, 0, 1) * (t ? .55 : 1) * 5);
    for (let i = 0; i < 18; i++) { const a = i * 2.4 + U(), alto_ = i < 6, f = alto_ ? entre(.4, 1.6) : entre(4, 11); this.nuvem.solta(V(p.x, p.y + .35, p.z), { v: V(Math.cos(a) * f, alto_ ? entre(4, 9) : entre(.5, 3), Math.sin(a) * f), R: alto_ ? entre(.6, 1.1) : entre(.5, 1.2), cresce: .3, freia: 3.6, dura: entre(1.4, 3.6), some: .9, alfa: entre(.45, .8), terra: entre(.5, 1) }); }
    for (let i = 0; i < 12; i++) { const n = V(U() - .5, U() * .8, U() - .5).normalize(), h = raio(alto, n, 7); E.estilhaco(h ? alto.clone().addScaledVector(n, h.t) : null, h, alto, n); }
    for (const q of E.gente()) { const c = q.pontos[1], l = Math.min(...q.pontos.map(x => x.distanceTo(p))); if (l > FERE) continue; const x = this.exposto(p, q); if (!x) continue; const dano = (l < MATA ? 230 - l * 20 : 88 * (1 - (l - MATA) / (FERE - MATA)) ** 1.15 + 8) * (.5 + .5 * x); E.ferir(q, dano, c.clone().sub(p).setY(0).normalize(), p, 'barriga'); }
    for (const G of E.grupos()) G.ouvir(p, 45); E.missao()?.barulho(p);
  }
  flash(b) {
    const E = this.E, p = V(b.p.x, b.p.y + .16, b.p.z), d = p.distanceTo(E.orelha()), t = !visivel(E.orelha(), p); E.som.estouro(E.ouvido(p), t, d); E.clarao(p, 900, 1.1); E.tremer(clamp(1 - d / 9, 0, 1) * 1.6);
    for (let i = 0; i < 4; i++) this.nuvem.solta(p, { v: V(entre(-1, 1), entre(.3, 1.2), entre(-1, 1)), R: entre(.4, .75), cresce: .4, freia: 2.5, dura: entre(1.4, 2.6), some: .8, alfa: .4 });
    for (const q of E.gente()) {
      const o = q.pontos[0], l = o.distanceTo(p); if (l > CEGA) continue; const direto = visivel(o, p); if (!direto && !visivel(o, V(p.x, p.y + .45, p.z))) continue; const lado = q.frente.dot(p.clone().sub(o).setY(0).normalize()), k = clamp(1.25 - l / CEGA, 0, 1) * (direto ? 1 : .7) * (l < 1.5 ? 1 : lado > .35 ? 1 : lado > -.2 ? .62 : .3); if (k > .16) E.cegar(q, k, p);
    }
    for (const G of E.grupos()) G.ouvir(p, 30); E.missao()?.barulho(p);
  }
  fumaca(b) { b.sai = 0; b.n = 0; b.chia = 0; b.fumo = DURA; }
  soprar(b, dt) {
    b.fumo -= dt; b.sai += dt; if (b.n < 24 && b.sai > b.n * .13) { b.n++; const a = U() * 6.28, f = entre(.5, 1) * lerp(1.6, 3.4, Math.min(1, b.n / 14)); this.nuvem.solta(V(b.p.x, b.p.y + .35, b.p.z), { v: V(Math.cos(a) * f, entre(.25, 1.35), Math.sin(a) * f), R: entre(1.15, 1.7), cresce: 1.3, freia: .85, dura: b.fumo + entre(1, 5), some: .22, alfa: .86 }); }
    if (b.fumo > 1 && (b.chia -= dt) <= 0) { b.chia = 1.12; const E = this.E; E.som.gas(E.ouvido(b.p), !visivel(E.orelha(), V(b.p.x, b.p.y + .1, b.p.z)), clamp(b.fumo / 6, .25, 1)); } if (b.fumo < -60) { b.fim = true; this.cena.remove(b.g); }
  }
}
