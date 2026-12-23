// Os quatro karts, montados com as mesmas peças do jogo. Frente = +Z.
import * as T from 'three';
import { Forma, boneco, MAT } from '../../src/modelos.js'; import { criaFaisca, rosto } from '../../src/faisca.js'; import { criaArma } from '../../src/armas.js';
const X = Math.PI / 2, OURO = '#f2b62c', CREME = '#fff4ea', VERM = '#d8263a';
function roda(tipo) { // deitada no eixo X
  const f = new Forma(), z = { rz: X };
  if (tipo === 'bala') { f.cone('#2b2140', 0, 0, 0, .34, .34, .3, 14, z).cone(CREME, 0, 0, 0, .27, .27, .33, 14, z); for (let k = 0; k < 5; k++) { const a = k / 5 * X * 4; for (const s of [-1, 1]) f.caixa(VERM, s * .165, Math.cos(a) * .14, Math.sin(a) * .14, .03, .24, .08, { rx: a + .5, v: 0 }); } }
  else if (tipo === 'ouro') { f.cone('#2b2140', 0, 0, 0, .34, .34, .3, 14, z).cone(OURO, 0, 0, 0, .23, .23, .34, 10, z).cone('#2f4fae', 0, 0, 0, .1, .1, .38, 8, z); }
  else if (tipo === 'engrenagem') { f.cone('#6b4a22', 0, 0, 0, .3, .3, .34, 12, z).cone(OURO, 0, 0, 0, .2, .2, .38, 8, z); for (let k = 0; k < 10; k++) { const a = k / 10 * X * 4; f.caixa('#8a6430', 0, Math.cos(a) * .32, Math.sin(a) * .32, .34, .1, .11, { rx: a }); } }
  else { f.cone('#2a1a22', 0, 0, 0, .36, .36, .32, 9, z).cone('#5a2433', 0, 0, 0, .22, .22, .36, 6, z).cone('#ff7a2a', 0, 0, 0, .1, .1, .38, 6, { ...z, b: 1 }); }
  return f;
}
const LATA = { // forma do kart de cada piloto
  faisca(f) { // trenó de presentes, com patins e lanterna
    f.placa('#b71f32', 1.15, 2.1, .25, .24, .5, { d0: -.08 }).placa('#e23a4a', 1.2, 1.0, .2, .5, .78, { z: -.5, d1: .04 }).caixa('#e23a4a', 0, .56, .78, .82, .3, .62, { topo: [.72, .5] }).caixa(OURO, 0, .52, 1.08, 1.1, .12, .14).placa(OURO, 1.26, 1.06, .2, .76, .84, { z: -.5 });
    for (const s of [-1, 1]) { f.caixa(OURO, s * .66, .2, .1, .08, .08, 1.5).cone(OURO, s * .66, .32, .92, .05, .05, .34, 6, { rx: .7 }); f.caixa('#2f9e4f', s * .34, .97, -.92, .36, .28, .34, { ry: s * .2 }).caixa(CREME, s * .34, .97, -.92, .38, .08, .36, { ry: s * .2 }).caixa(CREME, s * .34, .98, -.92, .08, .3, .36, { ry: s * .2 }); f.bola('#ffe08a', s * .3, .56, 1.13, .1, { b: 1, sub: 1 }); }
  },
  general(f) { // tambor de desfile com canhões de enfeite
    f.placa('#2349a8', 1.15, 2.0, .22, .24, .56, { d0: -.06 }).cone('#2f6bd8', 0, .74, -.62, .6, .6, .5, 14).cone(OURO, 0, .98, -.62, .64, .64, .08, 14).cone(OURO, 0, .5, -.62, .64, .64, .08, 14).caixa('#f4f1ff', 0, .62, .74, .8, .22, .7, { topo: [.7, .7] }).caixa(VERM, 0, .75, .74, .2, .06, .6).caixa(OURO, 0, .44, 1.05, 1.12, .14, .12);
    for (let k = 0; k < 8; k++) { const a = k * X / 2; f.caixa(CREME, Math.sin(a) * .61, .74, -.62 + Math.cos(a) * .61, .06, .44, .06, { rz: k % 2 ? .4 : -.4 }); } for (const s of [-1, 1]) f.cone('#33305c', s * .42, .5, -1.18, .13, .1, .36, 8, { rx: -X }).bola('#ffe08a', s * .34, .56, 1.1, .1, { b: 1 }).cone(OURO, s * .5, .8, .2, .03, .03, .5, 5, { rz: s * .15 }).bola(VERM, s * .54, 1.08, .2, .08);
  },
  golem(f) { // carroça de sino: madeira, ferro e bronze
    f.placa('#7a4a28', 1.3, 2.15, .12, .24, .52, { d0: -.05 }).caixa('#96602f', 0, .66, .84, 1.0, .3, .5, { topo: [.86, .8] }).caixa('#4b4560', 0, .6, 1.1, 1.24, .2, .12);
    for (const s of [-1, 1]) { f.caixa('#8a552c', s * .62, .66, -.3, .12, .34, 1.4).caixa('#4b4560', s * .63, .66, -.75, .16, .4, .12).caixa('#4b4560', s * .63, .66, .1, .16, .4, .12); f.cone('#6f4526', s * .5, 1.05, -1.0, .07, .07, 1.1, 6).cone(OURO, s * .3, .92, -1.0, .2, .08, .3, 8).bola('#ffe08a', s * .36, .66, 1.13, .1, { b: 1 }); } f.caixa('#6f4526', 0, 1.58, -1.0, 1.2, .12, .14).caixa('#f7f8ff', 0, 1.66, -1.0, 1.24, .08, .2);
  },
  krampus(f) { // carro de carvão com brasa
    f.placa('#33202e', 1.15, 2.05, .3, .22, .5, { d0: -.1 }).caixa('#4a2636', 0, .58, .7, .86, .3, .8, { topo: [.5, .6] }).caixa('#5e2c3e', 0, .72, -.7, 1.15, .5, .7, { topo: [1.12, 1.1] });
    for (let k = 0; k < 9; k++) f.bola(k % 3 ? '#1d1824' : '#ff6a22', (k % 3 - 1) * .32, 1.0 + (k % 2) * .06, -.95 + Math.floor(k / 3) * .25, .17, { sub: 0, b: k % 3 ? 0 : 1 }); for (const s of [-1, 1]) f.cone('#cbb89a', s * .4, .62, 1.12, .1, .01, .5, 6, { rx: 1.2, rz: -s * .3 }).cone('#6e6780', s * .5, .62, -1.1, .09, .13, .5, 7, { rx: -1.0 }).bola('#ff8a3a', s * .28, .62, 1.06, .09, { b: 1 }).cone('#8c2a3c', s * .6, .74, .1, .05, .05, .5, 5, { rx: X });
  },
};
const CONF = { faisca: ['bala', .86, .12, -.05], general: ['ouro', .8, .02, -.1], golem: ['engrenagem', .74, .3, -.22], krampus: ['brasa', .8, .02, -.1] };
export function criaKart(id) {
  const r = new T.Group(), lata = new T.Group(), f = new Forma(); LATA[id](f); lata.add(f.malha({ sombra: false })); r.add(lata); r.lata = lata; r.rodas = [];
  const [tr, esc, py, pz] = CONF[id], fr = roda(tr).malha({ sombra: false }); for (const [x, z] of [[-.7, .72], [.7, .72], [-.7, -.72], [.7, -.72]]) { const e = new T.Group(), g = fr.clone(); e.position.set(x, .34, z); e.add(g); r.add(e); r.rodas.push({ e, g, frente: z > 0 }); }
  const p = id === 'faisca' ? criaFaisca() : boneco(id === 'general' ? 'quebra_nozes' : id, false); p.scale.setScalar(esc); p.position.set(0, py, pz); p.traverse(o => { o.castShadow = false; }); lata.add(p); r.piloto = p; r.quem = id;
  for (const k in p.partes) if (/^(perna|canela)/.test(k)) p.partes[k].visible = false; // sentado: as pernas ficam dentro do kart
  if (p.partes.bengala) p.partes.bengala.visible = false; const B = p.partes; r.br = [B.braco_d, B.braco_e].map(b => b && [b, b.rotation.clone()]);
  const vol = new Forma().cone('#2b2140', 0, 0, 0, .2, .2, .05, 10, { rx: X }).malha({ sombra: false }); vol.position.set(0, .86, .42); vol.rotation.x = -.6; lata.add(vol); r.vol = vol;
  const esc2 = new T.Mesh(new T.IcosahedronGeometry(1.5, 2), new T.MeshBasicMaterial({ color: '#ffd76a', transparent: true, opacity: .22, depthWrite: false, blending: T.AdditiveBlending })); esc2.position.y = .8; esc2.visible = false; r.add(esc2); r.escudo = esc2;
  return r;
}
export function animaKart(r, k, t, dt) {
  const v = k.v || 0; for (const w of r.rodas) { w.g.rotation.x += v * dt / .36; if (w.frente) w.e.rotation.y += (-k.e * .42 - w.e.rotation.y) * Math.min(1, dt * 14); }
  const l = r.lata, q = Math.min(1, dt * 10); l.rotation.z += ((k.der ? -k.der * .1 : k.e * .05) - l.rotation.z) * q; l.position.y = Math.sin(t * 34 + k.n) * .008 * Math.min(1, .4 + v / 20); r.piloto.rotation.z += (-k.e * .14 - r.piloto.rotation.z) * q; r.piloto.rotation.y += (-k.e * .22 - r.piloto.rotation.y) * q; r.vol.rotation.z = -k.e * .9;
  const venceu = k.fim && k.pos < 4; r.br.forEach((b, i) => { if (!b) return; const s = i ? 1 : -1; b[0].rotation.x = venceu ? -2.7 + Math.sin(t * 9 + i) * .25 : -1.15 + k.e * s * .16; b[0].rotation.z = b[1].z + (venceu ? s * .25 : 0); });
  r.escudo.visible = k.escudo > 0; if (k.escudo > 0) r.escudo.material.opacity = k.escudo < 1.5 ? .08 + .16 * Math.abs(Math.sin(t * 12)) : .2 + .05 * Math.sin(t * 5);
  if (r.quem === 'faisca') rosto(r.piloto, dt, t, k.roda ? 'dor' : venceu || k.turbo > 0 ? 'feliz' : k.der ? 'bravo' : 'calmo', -k.e);
}
export const ICONE = { // miniatura 3D de cada item, também usada na pista
  chocolate: () => new Forma().modelo('chocolate', 0, 0, 0, 1).malha({ sombra: false }), neve: () => new Forma().bola('#f4f7ff', 0, .45, 0, .45, { sub: 1 }).malha({ sombra: false }),
  gelo: () => new Forma().placa('#8fdcff', 2.3, 1.9, .6, 0, .1, { v: .12 }).placa('#d8f5ff', 1.3, .9, .4, .1, .13, { v: .1, x: .2 }).malha({ sombra: false, mat: MAT.gelo }), rojao: () => criaArma('foguete'), sino: () => new Forma().cone(OURO, 0, .45, 0, .46, .22, .6, 10).cone(OURO, 0, .12, 0, .54, .46, .1, 10).bola('#8a5a2c', 0, .05, 0, .12).bola(OURO, 0, .8, 0, .12).malha({ sombra: false, mat: MAT.polido }),
};
