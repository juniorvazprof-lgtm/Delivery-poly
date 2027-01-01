// Armas, braços e mãos em primeira pessoa.
// Espaço da arma: -Z é o cano, +Y é para cima, origem no centro.
import * as T from 'three';
import { sombra } from './modelos.js';
import { Mao } from './mao.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new T.Vector3(x, y, z), Y = V(0, 1, 0), Z = V(0, 0, 1);
// Medidas em metros no espaço do modelo (+Z é o cano): eixo do cano x, e [z, y] do punho, do apoio e da boca. mira: altura da visada.
// peso: quanto a arma demora para acompanhar. vel: metros por segundo da bala. move: [peça, tipo, curso].
const longa = { auto: true, coice: 1, peso: 1 };
export const ARMAS = [
  { nome: 'Pistola de serviço', voz: 'pistola', bala: '9', arq: 'pistola-servico', len: .198, dupla: true, punho: [-.04, .051], boca: [.099, .125], mira: .155, move: ['slide', 'tiro', .048], trava: true, pente: 15, cad: .14, dano: 30, coice: .9, recarga: 2.1, peso: .45, vel: 360, salto: 2.6 },
  { nome: 'Calibre 12 de bomba', voz: 'escopeta', bala: '12', arq: 'calibre12-pump', len: .98, punho: [-.33, .05], tomba: -.4, apoio: [.17, .112], boca: [.49, .157], mira: .178, move: ['pump', 'ciclo', .085], cartucho: true, pente: 7, cad: .82, dano: 20, chumbos: 9, coice: 2.7, recarga: .72, peso: 1.1, vel: 400 },
  { nome: 'Fuzil de assalto', voz: 'fuzil', bala: '556', arq: 'rifle-assalto-padrao', ...longa, len: .83, punho: [-.137, .077], apoio: [.15, .157], boca: [.415, .163], mira: .243, visor: [-.03, .217], move: ['charge', 'tiro', .049], trava: true, pente: 30, cad: .095, dano: 35, recarga: 2.9, vel: 715 },
  { nome: 'Carabina', voz: 'carabina', bala: '556', arq: 'carabina-pistao', ...longa, len: .72, punho: [-.125, .077], apoio: [.14, .16], boca: [.36, .165], mira: .243, visor: [-.03, .217], move: ['charge', 'tiro', .049], trava: true, pente: 30, cad: .085, dano: 35, coice: 1.05, recarga: 2.8, peso: .9, vel: 680 },
  { nome: 'Submetralhadora', voz: 'smg', bala: '9', arq: 'smg-coronha-dobravel', ...longa, len: .454, punho: [-.029, .066], apoio: [.115, .147], boca: [.227, .153], mira: .216, move: ['charge', 'tiro', .049], pente: 32, cad: .07, dano: 24, coice: .55, recarga: 2.5, peso: .7, vel: 400 },
  { nome: 'Fuzil bullpup', voz: 'carabina', bala: '556', arq: 'rifle-bullpup', ...longa, len: .724, punho: [-.113, .077], apoio: [.13, .158], boca: [.362, .163], mira: .23, move: ['charge', 'tiro', .049], trava: true, pente: 30, cad: .08, dano: 40, coice: .95, recarga: 3.2, peso: .9, vel: 740 },
  { nome: 'Fuzil de precisão com luneta', voz: 'precisao', bala: '762', arq: 'rifle-marksman-mira', x: -.004, len: 1.234, punho: [-.32, .092], apoio: [.02, .172], boca: [.617, .179], mira: .262, luneta: true, move: ['charge', 'tiro', .049], trava: true, pente: 10, cad: .32, dano: 55, coice: 1.7, recarga: 3.1, peso: 1.35, vel: 850 },
  { nome: 'Fuzil de ferrolho', voz: 'precisao', bala: '762', arq: 'sniper-ferrolho-madeira', x: -.015, len: 1.17, punho: [-.236, .053], apoio: [.12, .135], boca: [.585, .145], mira: .205, move: ['bolt', 'ciclo', .082], pente: 5, cad: 1.2, dano: 110, coice: 2, recarga: 3.1, peso: 1.25, vel: 830 },
  { nome: 'Submetralhadora de tambor', voz: 'smg', bala: '9', arq: 'smg-carregador-tambor', ...longa, len: .712, punho: [-.097, .111], apoio: [.111, .198], boca: [.356, .198], mira: .266, move: ['charge', 'tiro', .049], pente: 50, cad: .075, dano: 32, coice: .65, recarga: 3.4, peso: 1.05, vel: 285 },
  { nome: 'Pistola compacta', voz: 'pistola', bala: '9', arq: 'pistola-compacta', len: .17, dupla: true, punho: [-.021, .046], boca: [.085, .119], mira: .149, move: ['slide', 'tiro', .048], trava: true, pente: 10, cad: .14, dano: 29, coice: 1, recarga: 2, peso: .4, vel: 330, salto: 2.8 },
  { nome: 'Cano serrado', voz: 'escopeta', bala: '762', arq: 'espingarda-cano-serrado', len: .464, punho: [-.187, .069], apoio: [-.02, .118], boca: [.232, .15], mira: .212, move: ['action', 'abre', .595], cartucho: true, pente: 2, cad: .3, dano: 20, chumbos: 10, coice: 2.9, recarga: .8, peso: .7, vel: 380 },
  { nome: 'Metralhadora', voz: 'metralhadora', bala: '762', arq: 'metralhadora-uso-geral', ...longa, x: .031, len: 1.2, punho: [-.291, .085], apoio: [.03, .16], boca: [.6, .179], mira: .278, move: ['charge', 'tiro', .049], pente: 100, cad: .085, dano: 45, coice: .9, recarga: 5, peso: 1.7, vel: 820 },
  // modeladas e animadas no Blender para o jogo (ferramentas/fuzis): os movimentos vêm no próprio arquivo. janela: por onde a cápsula sai; ombro: distância da arma, solta e na mira
  { nome: 'M16', voz: 'fuzil', bala: '556', arq: 'm16', ...longa, anima: true, ombro: [-.53, -.43], len: 1.006, punho: [-.2, -.088], tomba: -.3, boca: [.502, 0], mira: .064, janela: [-.086, .01], trava: true, pente: 30, cad: .08, dano: 35, recarga: 2.9, peso: 1.05, vel: 950 },
  { nome: 'AK-47', voz: 'metralhadora', bala: '762', arq: 'ak47', ...longa, anima: true, ombro: [-.47, -.46], len: .87, punho: [-.16, -.092], tomba: -.25, boca: [.436, 0], mira: .048, janela: [-.03, .012], pente: 30, cad: .1, dano: 45, coice: 1.3, recarga: 3, peso: 1.1, vel: 715 },
  { nome: 'M4', voz: 'carabina', bala: '556', arq: 'm4', ...longa, anima: true, ombro: [-.47, -.46], len: .69, punho: [-.2, -.088], tomba: -.3, boca: [.275, 0], mira: .064, janela: [-.086, .01], trava: true, pente: 30, cad: .075, dano: 34, coice: 1.1, recarga: 2.8, peso: .85, vel: 800 },
  { nome: 'FAL', voz: 'metralhadora', bala: '762', arq: 'fal', ...longa, anima: true, ombro: [-.5, -.4], len: 1.015, punho: [-.212, -.082], tomba: -.5, boca: [.47, 0], mira: .042, janela: [-.045, .012], trava: true, pente: 20, cad: .09, dano: 55, coice: 1.75, recarga: 3.1, peso: 1.2, vel: 800 },
  { nome: 'AR-10', voz: 'precisao', bala: '762', arq: 'ar10', ...longa, auto: false, anima: true, ombro: [-.47, -.42], len: .87, punho: [-.222, -.091], tomba: -.3, boca: [.4, 0], mira: .067, ponto: [-.112, .067], janela: [-.086, .01], trava: true, pente: 20, cad: .11, dano: 52, coice: 1.5, recarga: 3, peso: 1.05, vel: 790 },
  { nome: 'Pistola 9 mm', voz: 'pistola', bala: '9', arq: 'pistola9', anima: true, len: .204, dupla: true, punho: [-.047, -.055], tomba: -.3, boca: [.094, 0], mira: .0146, janela: [-.003, .008], trava: true, pente: 17, cad: .13, dano: 30, coice: .9, recarga: 2.1, peso: .45, vel: 370, salto: 2.6 }
];

const tecido = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), metal = new T.MeshStandardMaterial({ color: 0x1c1d20, roughness: .45 });
export const materiais = [tecido, metal];
// manga: malha com dobras de verdade (altura gravada em manga.json) e relevo fino por textura
let dobras = null;
export function prepararManga(altura, cor, relevo) { dobras = altura; for (const m of [cor, relevo]) { m.wrapS = m.wrapT = T.RepeatWrapping; } cor.colorSpace = T.SRGBColorSpace; tecido.map = cor; tecido.normalMap = relevo; tecido.normalScale.set(.6, .6); tecido.needsUpdate = true; }
function manga(r0, r1, fundo) {                        // y de 0 (perto do pulso) a 1
  const A = dobras.length - 1, B = 24, p = [], uv = [], ix = []; for (let i = 0; i <= A; i++) for (let k = 0; k <= B; k++) { const t = i / A, a = k / B * Math.PI * 2, h = dobras[fundo ? A - i : i][k % B], r = r0 + (r1 - r0) * t + (h - .42) * .0062 * Math.min(1, t * 9 + .15); p.push(Math.cos(a) * r, t, -Math.sin(a) * r); uv.push(k / B, fundo ? 1 - t : t); }
  for (let i = 0; i < A; i++) for (let k = 0; k < B; k++) { const a = i * (B + 1) + k, b = a + B + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.scale(1, .28, 1); g.computeVertexNormals(); g.scale(1, 1 / .28, 1);
  const n = g.attributes.normal; for (let i = 0; i <= A; i++) { const a = i * (B + 1), b = a + B; for (const c of 'XYZ') { const m = (n['get' + c](a) + n['get' + c](b)) / 2; n['set' + c](a, m); n['set' + c](b, m); } }
  return sombra(new T.Mesh(g, tecido));
}
// braços completos: ombro fixo no corpo, cotovelo resolvido por geometria
export class Bracos {
  constructor(pai) {
    this.b = [1, -1].map(L => { const o = { L, mao: new Mao(L), ante: manga(.0345, .051, false), braco: manga(.051, .068, true), cot: sombra(new T.Mesh(new T.SphereGeometry(.050, 20, 14), tecido)) }; pai.add(o.mao.g, o.ante, o.braco, o.cot); return o; });
  }
  // polícia: luva e manga preta; bandido: mão nua e moletom cinza
  vestir(luva, cor) { this.b.forEach(o => o.mao.vestir(luva)); tecido.color.set(cor || (luva ? 0x4c5058 : 0xd8d6d0)); }
  // dt: tempo para os dedos chegarem à pose; sem dt, chegam na hora
  dedos(i, pose, gatilho = 0, dt = 0) { this.b[i].mao.posar(pose, dt ? 1 - Math.exp(-dt * 16) : 1, gatilho); }
  // alvo de cada mão: {p, q} no espaço do suporte
  pose(i, p, q) {
    const o = this.b[i], L = o.L, m = o.mao; m.g.position.copy(p); m.g.quaternion.copy(q);
    const pulso = m.pulso.clone().applyQuaternion(q).add(p), ombro = V(.2 * L, -.235, .1), d = pulso.clone().sub(ombro), D = d.length(), f = Math.max(.265, D * .5), u = Math.max(.29, D * .515);
    const dir = d.clone().normalize(), a = (u * u + D * D - f * f) / (2 * D), h = Math.sqrt(Math.max(0, u * u - a * a)), dobra = V(.75 * L, -1, .15); dobra.addScaledVector(dir, -dobra.dot(dir)).normalize();
    const cot = ombro.clone().addScaledVector(dir, a).addScaledVector(dobra, h);
    // a manga cobre o fim da luva; a mão acompanha um pouco o antebraço, como um pulso
    const eixo = cot.clone().sub(pulso).normalize(), liga = (m, de, ate) => { const e = ate.clone().sub(de), l = e.length(); m.position.copy(de); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(Y, e.divideScalar(l)); };
    liga(o.ante, pulso.clone().addScaledVector(eixo, -.022), cot); liga(o.braco, cot, ombro); o.cot.position.copy(cot);
  }
}

function caixinha(cor, w, h, d) { const g = new T.Group(); g.add(new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color: cor, roughness: .5 }))); return g; }

// so: só o vidro e o ponto, para a mira que já vem no modelo
function pontoVermelho(so) {
  const v = new T.Group(), q = (x, y, w, a, d = .03) => { const o = new T.Mesh(new T.BoxGeometry(w, a, d), metal); o.position.set(x, y, 0); v.add(o); }; if (!so) { q(0, -.002, .034, .01, .05); q(0, -.014, .018, .02, .04); q(-.0165, .024, .003, .038); q(.0165, .024, .003, .038); q(0, .043, .036, .003); }
  const vidro = new T.Mesh(so ? new T.CircleGeometry(.0131, 20) : new T.PlaneGeometry(.03, .035), new T.MeshBasicMaterial({ color: 0x9fc4d8, transparent: true, opacity: .08, depthWrite: false })); vidro.position.set(0, so ? 0 : .024, 0); v.add(vidro);
  const ponto = new T.Mesh(new T.CircleGeometry(.0009, 10), new T.MeshBasicMaterial({ color: new T.Color(9, .5, .3) })); ponto.position.set(0, so ? 0 : .026, .001); v.add(ponto); return v;
}
// desgaste: sujeira e brilho irregular no metal, calculados na posição da peça
// uma vez só por material, e antes da luz do lugar: refazer depois apagava a luz e misturava programas gráficos
const gastos = new WeakSet();
function gastar(m) {
  if (gastos.has(m)) return; gastos.add(m);
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP;float hq(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float nq(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hq(i),hq(i+vec3(1,0,0)),f.x),mix(hq(i+vec3(0,1,0)),hq(i+vec3(1,1,0)),f.x),f.y),mix(mix(hq(i+vec3(0,0,1)),hq(i+vec3(1,0,1)),f.x),mix(hq(i+vec3(0,1,1)),hq(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
float su=nq(vP*30.)*.6+nq(vP*110.)*.4,ri=smoothstep(.8,.9,nq(vec3(vP.xy*260.,vP.z*40.)));roughnessFactor=clamp(roughnessFactor+(su-.45)*.5-ri*.12,.12,1.);diffuseColor.rgb*=.72+su*.5;diffuseColor.rgb+=ri*.02;`);
  };
}
gastar(metal);
function acabar(g) {
  sombra(g); g.traverse(q => {
    if (!q.isMesh || !q.material.isMeshStandardMaterial) return; let m = q.material; if (m.userData.ok) return;
    if (m.transmission) { q.material = new T.MeshBasicMaterial({ color: 0x24303a }); return; }
    m.userData.ok = true; if (m.map && m.roughnessMap) { m.envMapIntensity = .9; m.metalness = .8; m.normalScale.set(1, 1); for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = 4; return; } m.metalness = Math.min(m.metalness, .55); m.roughness = Math.max(.38, m.roughness); m.envMapIntensity = .9;
    if (m.name === 'steelBright') m.color.multiplyScalar(.3); else if (/alloy|gunmetal|polymerBlack|rubber/.test(m.name)) m.color.multiplyScalar(.6); else if (m.name === 'walnut') m.color.multiplyScalar(.42); else if (/paint|Tan/.test(m.name)) m.color.multiplyScalar(.55);
    if (/ember/.test(m.name)) { m.emissiveIntensity = .25; m.color.multiplyScalar(.5); } else gastar(m);
  });
}
// mão esquerda: na pistola cobre a direita; na arma longa segura por baixo, dedos para o lado de fora e polegar ao longo do cano
const base3 = (x, z) => { const X = V(...x).normalize(), Z_ = V(...z).negate().normalize(), Y_ = V(0, 0, 0).crossVectors(Z_, X).normalize(); X.crossVectors(Y_, Z_); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y_, Z_)); };
const esquerda = def => def.dupla ? new T.Quaternion() : base3([.2, .97, 0], [.8, 0, -.6]);
// Movimentos gravados no arquivo: lê cada clipe no instante pedido. 'mao' é o alvo da mão esquerda e 'inclina' o quanto a arma toda mexe.
class Anima {
  constructor(cena, clipes, g) {
    const no = n => cena.getObjectByName(n); this.mao = no('mao'); this.inclina = no('inclina'); this.pente = no('magazine'); this.m = JSON.parse(this.inclina.userData.marcas); this.c = {}; this.tiroT = 9; this.atirou = false; this.dedo = 0; this.passa = null;
    for (const c of clipes) this.c[c.name] = c.tracks.map(k => { const i = k.name.lastIndexOf('.'), o = no(k.name.slice(0, i)); return { o, v: o[k.name.slice(i + 1)], f: k.createInterpolant() }; });
    this.solto = [...new Set(Object.values(this.c).flat().map(k => k.o))].map(o => ({ o, p: o.position.clone(), q: o.quaternion.clone() }));
    g.updateMatrixWorld(true); this.base = new T.Matrix4().copy(g.matrixWorld).invert().multiply(this.mao.parent.matrixWorld); this.giro = new T.Quaternion().setFromRotationMatrix(this.base);
  }
  toca(n, t) { for (const k of this.c[n]) k.v.fromArray(k.f.evaluate(t)); }
  repouso() { for (const s of this.solto) { s.o.position.copy(s.p); s.o.quaternion.copy(s.q); } this.pente.visible = true; }
  alvo() { return { p: this.mao.position.clone().applyMatrix4(this.base), q: this.giro.clone().multiply(this.mao.quaternion) }; }
  // um quadro: peças do tiro, gatilho e, se houver, a recarga no ponto q (0 a 1). aberto: vazia, com o ferrolho preso atrás
  quadro(dt, { puxado, aberto, clipe, q }) {
    this.repouso(); this.tiroT += dt; const t = this.m.tiro; if (this.atirou) this.toca('tiro', Math.min(this.tiroT, aberto ? t.atras : t.dur) * t.lento);
    this.dedo += ((puxado ? 1 : 0) - this.dedo) * (1 - Math.exp(-dt * 40)); this.toca('gatilho', this.dedo);
    if (!clipe) { this.passa = null; return null; } const m = this.m[clipe]; this.toca(clipe, q * m.dur); this.pente.visible = !(m.some && q > m.some[0] && q < m.some[1]); if (clipe === 'vazia') this.atirou = true;
    // trocou a calma pela rápida no meio: a mão passa de um caminho ao outro
    const a = this.alvo(); if (this.clipe !== clipe || !this.passa) { this.passa = this.passa && this.ult ? { ...this.ult, k: 1 } : { k: 0 }; this.clipe = clipe; } if (this.passa.k > 0) { this.passa.k -= dt / .22; const k = Math.max(0, this.passa.k), e = k * k * (3 - 2 * k); a.p.lerp(this.passa.p, e); a.q.slerp(this.passa.q, e); } else this.ult = { p: a.p.clone(), q: a.q.clone() };
    let pose = 'apoio'; for (const [x, d] of m.dedos) if (q >= x) pose = d; return { ...a, pose };
  }
}
// arma animada na mão de um bot: uma malha só, sem clipes. fita: remendo de fita isolante, só dos bandidos
const juntas = {};
function juntar(def, cena, fita) {
  const J = juntas[def.arq + fita] ||= (() => { const L = []; let mat; cena.updateMatrixWorld(true); const inv = cena.matrixWorld.clone().invert(); cena.traverse(o => { if (!o.isMesh || (o.name === 'fita' && !fita)) return; mat = o.material; L.push(o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))); }); return { g: mergeGeometries(L), mat }; })();
  const c = new T.Group(), m = cena.getObjectByName('mao').clone(); c.add(new T.Mesh(J.g, J.mat), m); return c;
}
// modelo do pacote: escala real, peças com nome
export function montar(def, cena, clipes, fita = false) {
  const bot = def.anima && !clipes; if (bot) cena = juntar(def, cena, fita);
  const cy = new T.Box3().setFromObject(cena).getCenter(V(0, 0, 0)).y, eixo = new T.Group(), g = new T.Group(); eixo.rotation.y = Math.PI; eixo.position.set(def.x || 0, -cy, 0); eixo.add(cena); g.add(eixo);
  const pt = ([z, y]) => V(0, y - cy, -z), no = n => cena.getObjectByName(n), anima = def.anima && clipes && new Anima(cena, clipes, g), mag = !anima && no('magazine'); let pente = new T.Group(), centro, oculto = false;
  g.updateMatrixWorld(true);
  if (mag) { const c = new T.Box3().setFromObject(mag).getCenter(V(0, 0, 0)); pente.attach(mag); centro = V(0, c.y, c.z); }
  else if (!anima && !bot) { oculto = true; const real = no('cartucho'), c = real ? new T.Group() : def.cartucho ? caixinha(0xa32019, .019, .019, .06) : caixinha(0x1d1e21, .06, .09, .12); centro = pt([def.punho[0] + .1, def.punho[1] + .03]); if (real) { real.removeFromParent(); real.scale.setScalar(1.25); c.add(real); } c.children[0].position.copy(centro); pente.add(c); }
  g.add(pente);
  if (def.visor) { const v = pontoVermelho(); v.position.copy(pt(def.visor)); g.add(v); }
  if (def.ponto && !bot) { const v = pontoVermelho(true); v.position.copy(pt(def.ponto)); g.add(v); }
  acabar(g);
  const maoB = bot && no('mao'), fixa = anima?.alvo() || (bot && { p: g.worldToLocal(maoB.getWorldPosition(V(0, 0, 0))), q: maoB.getWorldQuaternion(new T.Quaternion()) }), esq = fixa?.p || pt(def.apoio || def.punho); if (!def.dupla && !fixa) esq.add(V(0, -.006, 0));
  const peca = def.move && no(def.move[0]), z0 = peca?.position.z;
  return {
    def, g, anima, janela: def.janela && pt(def.janela).add(V(.02, 0, 0)), pente, penteC: centro, oculto, dir: { p: pt(def.punho), q: new T.Quaternion().setFromAxisAngle(V(1, 0, 0), def.tomba || 0) }, esq: { p: esq, q: fixa?.q || esquerda(def) }, boca: pt(def.boca), mira: def.mira - cy, mun: def.pente, puxa: 0, acomp: 0,
    // s: 0 fechado, 1 todo atrás (ou aberto)
    mover(s) { if (!peca) return; if (def.move[1] === 'abre') peca.rotation.x = s * def.move[2]; else peca.position.z = z0 - s * def.move[2]; this.acomp = def.move[0] === 'pump' ? s * def.move[2] : 0; }
  };
}
// modelo enviado pela pessoa: medidas em meia arma, porque a escala e a origem são desconhecidas
function montarSolta(def, origem) {
  const eixo = new T.Group(); eixo.add(origem); eixo.quaternion.copy(def.giro); const corpo = new T.Group(); corpo.add(eixo); corpo.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(corpo), s = b.getSize(V(0, 0, 0)), k = def.len / s.z; eixo.position.sub(b.getCenter(V(0, 0, 0))); corpo.scale.setScalar(k);
  const h = def.len / 2, pt = ([f, a]) => V(0, a * h, -f * h), g = new T.Group(), pente = caixinha(0x1d1e21, .02, .1, .032), c = pt(def.punho).add(V(0, -.05, .006)); pente.children[0].position.copy(c); g.add(corpo, pente); sombra(g);
  const esq = pt(def.apoio).add(V(0, -.012, 0)); return { def, g, pente, penteC: c, oculto: true, dir: { p: pt(def.punho), q: new T.Quaternion() }, esq: { p: esq, q: esquerda(def) }, boca: pt(def.boca), mira: def.mira * h, mun: def.pente, acomp: 0, mover() { } };
}
export function deArquivo(cena, giro, len) {
  const curta = len < .32; return montarSolta({ nome: 'Arma enviada', voz: 'fuzil', bala: '556', giro, len, dupla: curta, punho: [curta ? -.6 : -.4, curta ? -.3 : -.15], apoio: curta ? [-.55, -.42] : [.4, .02], boca: [1, .2], mira: .7, pente: 30, cad: .1, auto: true, dano: 34, coice: 1, recarga: 2.6, peso: 1, vel: 700 }, cena);
}

// Recarga em etapas. Devolve a pose da mão esquerda, do carregador e o quanto a arma inclina.
const suave = t => t * t * (3 - 2 * t), CINTO = V(-.13, -.42, .02);
export function poseRecarga(a, q, base) {              // q: 0 a 1; base: posição da arma no suporte
  const cinto = CINTO.clone().sub(base), noPente = a.penteC.clone().add(V(0, -.035, .0)), fora = noPente.clone().add(V(-.02, -.13, .03)), apoio = a.esq.p;
  const c = a.def.cartucho ? [[0, apoio], [.35, cinto], [.72, fora], [.88, noPente], [1, apoio]] : [[0, apoio], [.14, noPente], [.24, fora], [.4, cinto], [.52, cinto], [.7, fora], [.8, noPente], [.86, noPente.clone().add(V(0, -.03, 0))], [.89, noPente], [1, apoio]];
  let i = 0; while (i < c.length - 2 && q > c[i + 1][0]) i++; const t = suave(T.MathUtils.clamp((q - c[i][0]) / (c[i + 1][0] - c[i][0]), 0, 1)), p = c[i][1].clone().lerp(c[i + 1][1], t);
  const leva = a.def.cartucho ? q > .35 && q < .88 : (q > .14 && q < .24) || (q > .46 && q < .8), some = a.def.cartucho ? q <= .35 || q >= .88 : q >= .24 && q <= .46;
  const longe = T.MathUtils.clamp(Math.min(q / .12, (1 - q) / .12), 0, 1), e = suave(longe);
  return { p, giro: 1 - e, pente: leva ? p.clone().sub(noPente) : V(0, 0, 0), some, inclina: e };
}
