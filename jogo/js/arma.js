// Armas, braços e mãos em primeira pessoa.
// Espaço da arma: -Z é o cano, +Y é para cima, origem no centro.
import * as T from 'three';
import { sombra } from './modelos.js';

const V = (x, y, z) => new T.Vector3(x, y, z), Y = V(0, 1, 0), Z = V(0, 0, 1);
// Medidas em metros no espaço do modelo (+Z é o cano): eixo do cano x, e [z, y] do punho, do apoio e da boca. mira: altura da visada.
// peso: quanto a arma demora para acompanhar. vel: metros por segundo da bala. move: [peça, tipo, curso].
const longa = { auto: true, coice: 1, peso: 1 };
export const ARMAS = [
  { nome: 'Pistola de serviço', arq: 'pistola-servico', len: .198, dupla: true, punho: [-.04, .051], boca: [.099, .125], mira: .155, move: ['slide', 'tiro', .048], pente: 15, cad: .14, dano: 30, coice: .9, recarga: 2.1, peso: .45, vel: 360, salto: 2.6 },
  { nome: 'Fuzil de assalto', arq: 'rifle-assalto-padrao', ...longa, len: .83, punho: [-.137, .077], apoio: [.15, .157], boca: [.415, .163], mira: .243, visor: [-.03, .217], move: ['charge', 'tiro', .049], pente: 30, cad: .095, dano: 34, recarga: 2.9, vel: 715 },
  { nome: 'Carabina', arq: 'carabina-pistao', ...longa, len: .72, punho: [-.125, .077], apoio: [.14, .16], boca: [.36, .165], mira: .243, visor: [-.03, .217], move: ['charge', 'tiro', .049], pente: 30, cad: .085, dano: 32, coice: 1.05, recarga: 2.8, peso: .9, vel: 680 },
  { nome: 'Submetralhadora', arq: 'smg-coronha-dobravel', ...longa, len: .454, punho: [-.029, .066], apoio: [.115, .147], boca: [.227, .153], mira: .216, move: ['charge', 'tiro', .049], pente: 32, cad: .07, dano: 22, coice: .55, recarga: 2.5, peso: .7, vel: 400 },
  { nome: 'Espingarda de repetição', arq: 'espingarda-pump', x: .008, len: .92, punho: [-.161, .055], apoio: [.121, .122], boca: [.46, .15], mira: .188, move: ['pump', 'ciclo', .076], cartucho: true, pente: 6, cad: .85, dano: 16, chumbos: 9, coice: 2.4, recarga: .85, peso: 1.1, vel: 400 },
  { nome: 'Fuzil bullpup', arq: 'rifle-bullpup', ...longa, len: .724, punho: [-.113, .077], apoio: [.13, .158], boca: [.362, .163], mira: .23, move: ['charge', 'tiro', .049], pente: 30, cad: .08, dano: 33, coice: .95, recarga: 3.2, peso: .9, vel: 740 },
  { nome: 'Fuzil de precisão com luneta', arq: 'rifle-marksman-mira', x: -.004, len: 1.234, punho: [-.32, .092], apoio: [.02, .172], boca: [.617, .179], mira: .262, luneta: true, move: ['charge', 'tiro', .049], pente: 10, cad: .32, dano: 85, coice: 1.7, recarga: 3.1, peso: 1.35, vel: 850 },
  { nome: 'Fuzil de ferrolho', arq: 'sniper-ferrolho-madeira', x: -.015, len: 1.17, punho: [-.236, .053], apoio: [.12, .135], boca: [.585, .145], mira: .205, move: ['bolt', 'ciclo', .082], pente: 5, cad: 1.2, dano: 120, coice: 2, recarga: 3.1, peso: 1.25, vel: 830 },
  { nome: 'Submetralhadora de tambor', arq: 'smg-carregador-tambor', ...longa, len: .712, punho: [-.097, .111], apoio: [.111, .198], boca: [.356, .198], mira: .266, move: ['charge', 'tiro', .049], pente: 50, cad: .075, dano: 24, coice: .65, recarga: 3.4, peso: 1.05, vel: 285 },
  { nome: 'Pistola compacta', arq: 'pistola-compacta', len: .17, dupla: true, punho: [-.021, .046], boca: [.085, .119], mira: .149, move: ['slide', 'tiro', .048], pente: 10, cad: .14, dano: 27, coice: 1, recarga: 2, peso: .4, vel: 330, salto: 2.8 },
  { nome: 'Cano serrado', arq: 'espingarda-cano-serrado', len: .464, punho: [-.187, .069], apoio: [-.02, .118], boca: [.232, .15], mira: .212, move: ['action', 'abre', .595], cartucho: true, pente: 2, cad: .3, dano: 17, chumbos: 10, coice: 2.9, recarga: .8, peso: .7, vel: 380 },
  { nome: 'Metralhadora', arq: 'metralhadora-uso-geral', ...longa, x: .031, len: 1.2, punho: [-.291, .085], apoio: [.03, .16], boca: [.6, .179], mira: .278, move: ['charge', 'tiro', .049], pente: 100, cad: .085, dano: 38, coice: .9, recarga: 5, peso: 1.7, vel: 820 }
];

const pele = new T.MeshStandardMaterial({ color: 0xc08c6e, roughness: .58 }), unha = new T.MeshStandardMaterial({ color: 0xd9ab93, roughness: .35 });
const tecido = new T.MeshStandardMaterial({ color: 0xb9b8b5, roughness: .98 }), metal = new T.MeshStandardMaterial({ color: 0x1c1d20, roughness: .45 });
export const materiais = [pele, tecido, metal];
export function roupa(escura) { pele.color.set(escura ? 0x17181b : 0xc08c6e); pele.roughness = escura ? .85 : .58; unha.color.set(escura ? 0x17181b : 0xd9ab93); unha.roughness = escura ? .85 : .35; tecido.color.set(escura ? 0x1c1f24 : 0x9a9996); }

const seg = (g, a, b, r, m = pele, r2 = r) => {        // osso arredondado entre dois pontos
  const d = b.clone().sub(a), l = d.length(), o = new T.Mesh(new T.CylinderGeometry(r2, r, l, 12, 1), m); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(Y, d.normalize()); g.add(o);
  for (const [p, q] of [[a, r], [b, r2]]) { const e = new T.Mesh(new T.SphereGeometry(q, 12, 8), m); e.position.copy(p); g.add(e); }
};
// mão fechada em torno de um eixo vertical na origem; L = 1 direita, -1 esquerda. O pulso sai para trás.
export const PULSO = L => V(.016 * L, -.02, .105);
function mao(L, gatilho) {
  const g = new T.Group(), p = (x, y, z) => V(x * L, y, z);
  const palma = new T.Mesh(new T.SphereGeometry(1, 18, 14), pele); palma.scale.set(.021, .046, .043); palma.position.copy(p(.026, -.006, .03)); g.add(palma);
  const dorso = new T.Mesh(new T.SphereGeometry(1, 16, 12), pele); dorso.scale.set(.026, .036, .036); dorso.position.copy(p(.014, -.004, .05)); g.add(dorso);
  seg(g, p(.018, -.006, .055), PULSO(L), .031, pele, .026);
  for (let i = 0; i < 4; i++) {
    const y = .026 - i * .0195, r = .0098 - (i === 3 ? .0014 : 0), base = p(.033, y, .008);
    if (gatilho && i === 0) { const a = p(.027, y + .006, -.034), b = p(.021, y + .007, -.066); seg(g, base, a, r); seg(g, a, b, r, pele, r * .85); continue; }
    const a = p(.027, y - .001, -.031), b = p(-.008, y - .002, -.041), c = p(-.027, y - .002, -.018); seg(g, base, a, r); seg(g, a, b, r, pele, r * .95); seg(g, b, c, r * .95, pele, r * .85);
  }
  const t0 = p(.012, .03, .042), t1 = p(-.014, .042, .018), t2 = p(-.022, .043, -.016); seg(g, t0, t1, .0135, pele, .0115); seg(g, t1, t2, .0115, pele, .0095);
  const u = new T.Mesh(new T.SphereGeometry(.0075, 10, 8), unha); u.scale.set(.5, .9, 1.2); u.position.copy(p(-.029, .046, -.016)); g.add(u);
  return sombra(g);
}
function manga(r0, r1, dobras) {                       // y de 0 (perto do pulso) a 1
  const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, k = Math.pow(Math.abs(Math.sin(t * Math.PI * dobras + Math.sin(t * 9) * .5)), 6); pts.push(new T.Vector2(r0 + (r1 - r0) * t - k * .0035 + Math.sin(t * 31) * .0011, t)); }
  return sombra(new T.Mesh(new T.LatheGeometry(pts, 22), tecido));
}
// braços completos: ombro fixo no corpo, cotovelo resolvido por geometria
export class Bracos {
  constructor(pai) {
    this.b = [1, -1].map(L => { const o = { L, mao: mao(L, L > 0), ante: manga(.036, .05, 6), braco: manga(.05, .066, 4), cot: sombra(new T.Mesh(new T.SphereGeometry(.0505, 18, 14), tecido)), punho: sombra(new T.Mesh(new T.TorusGeometry(.0335, .0055, 8, 22), tecido)) }; pai.add(o.mao, o.ante, o.braco, o.cot, o.punho); return o; });
  }
  // alvo de cada mão: {p, q} no espaço do suporte
  pose(i, p, q) {
    const o = this.b[i], L = o.L; o.mao.position.copy(p); o.mao.quaternion.copy(q);
    const pulso = PULSO(L).multiplyScalar(.93).applyQuaternion(q).add(p), ombro = V(.2 * L, -.235, .1), d = pulso.clone().sub(ombro), D = d.length(), f = Math.max(.265, D * .5), u = Math.max(.29, D * .515);
    const dir = d.clone().normalize(), a = (u * u + D * D - f * f) / (2 * D), h = Math.sqrt(Math.max(0, u * u - a * a)), dobra = V(.75 * L, -1, .15); dobra.addScaledVector(dir, -dobra.dot(dir)).normalize();
    const cot = ombro.clone().addScaledVector(dir, a).addScaledVector(dobra, h);
    const liga = (m, de, ate) => { const e = ate.clone().sub(de), l = e.length(); m.position.copy(de); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(Y, e.divideScalar(l)); };
    liga(o.ante, pulso, cot); liga(o.braco, cot, ombro); o.cot.position.copy(cot); o.punho.position.copy(pulso); o.punho.quaternion.setFromUnitVectors(Z, cot.clone().sub(pulso).normalize());
  }
}

function caixinha(cor, w, h, d) { const g = new T.Group(); g.add(new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color: cor, roughness: .5 }))); return g; }

function pontoVermelho() {
  const v = new T.Group(), q = (x, y, w, a, d = .03) => { const o = new T.Mesh(new T.BoxGeometry(w, a, d), metal); o.position.set(x, y, 0); v.add(o); }; q(0, -.002, .034, .01, .05); q(0, -.014, .018, .02, .04); q(-.0165, .024, .003, .038); q(.0165, .024, .003, .038); q(0, .043, .036, .003);
  const vidro = new T.Mesh(new T.PlaneGeometry(.03, .035), new T.MeshBasicMaterial({ color: 0x9fc4d8, transparent: true, opacity: .08, depthWrite: false })); vidro.position.set(0, .024, 0); v.add(vidro);
  const ponto = new T.Mesh(new T.CircleGeometry(.0009, 10), new T.MeshBasicMaterial({ color: new T.Color(9, .5, .3) })); ponto.position.set(0, .026, .001); v.add(ponto); return v;
}
// desgaste: sujeira e brilho irregular no metal, calculados na posição da peça
function gastar(m) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vP;float hq(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float nq(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hq(i),hq(i+vec3(1,0,0)),f.x),mix(hq(i+vec3(0,1,0)),hq(i+vec3(1,1,0)),f.x),f.y),mix(mix(hq(i+vec3(0,0,1)),hq(i+vec3(1,0,1)),f.x),mix(hq(i+vec3(0,1,1)),hq(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
float su=nq(vP*30.)*.6+nq(vP*110.)*.4,ri=smoothstep(.8,.9,nq(vec3(vP.xy*260.,vP.z*40.)));roughnessFactor=clamp(roughnessFactor+(su-.45)*.5-ri*.12,.12,1.);diffuseColor.rgb*=.72+su*.5;diffuseColor.rgb+=ri*.02;`);
  };
}
function acabar(g) {
  sombra(g); g.traverse(q => {
    if (!q.isMesh || !q.material.isMeshStandardMaterial) return; let m = q.material; if (m.userData.ok) return;
    if (m.transmission) { q.material = new T.MeshBasicMaterial({ color: 0x24303a }); return; }
    m.userData.ok = true; m.metalness = Math.min(m.metalness, .55); m.roughness = Math.max(.38, m.roughness); m.envMapIntensity = .9;
    if (m.name === 'steelBright') m.color.multiplyScalar(.3); else if (/alloy|gunmetal|polymerBlack|rubber/.test(m.name)) m.color.multiplyScalar(.6); else if (m.name === 'walnut') m.color.multiplyScalar(.42); else if (/paint|Tan/.test(m.name)) m.color.multiplyScalar(.55);
    if (/ember/.test(m.name)) { m.emissiveIntensity = .25; m.color.multiplyScalar(.5); } else gastar(m);
  });
}
const esquerda = def => new T.Quaternion().setFromEuler(def.dupla ? new T.Euler(-.1, -.12, .12) : new T.Euler(0, .15, -1.25));
// modelo do pacote: escala real, peças com nome
export function montar(def, cena) {
  const cy = new T.Box3().setFromObject(cena).getCenter(V(0, 0, 0)).y, eixo = new T.Group(), g = new T.Group(); eixo.rotation.y = Math.PI; eixo.position.set(def.x || 0, -cy, 0); eixo.add(cena); g.add(eixo);
  const pt = ([z, y]) => V(0, y - cy, -z), no = n => cena.getObjectByName(n), mag = no('magazine'); let pente = new T.Group(), centro, oculto = false;
  g.updateMatrixWorld(true);
  if (mag) { const c = new T.Box3().setFromObject(mag).getCenter(V(0, 0, 0)); pente.attach(mag); centro = V(0, c.y, c.z); }
  else { oculto = true; const c = def.cartucho ? caixinha(0xa32019, .019, .019, .06) : caixinha(0x1d1e21, .06, .09, .12); centro = pt([def.punho[0] + .1, def.punho[1] + .03]); c.children[0].position.copy(centro); pente.add(c); }
  g.add(pente);
  if (def.visor) { const v = pontoVermelho(); v.position.copy(pt(def.visor)); g.add(v); }
  acabar(g);
  const esq = pt(def.apoio || def.punho); esq.add(def.dupla ? V(-.012, -.012, -.012) : V(0, -.012, 0));
  const peca = def.move && no(def.move[0]), z0 = peca?.position.z;
  return {
    def, g, pente, penteC: centro, oculto, dir: { p: pt(def.punho), q: new T.Quaternion() }, esq: { p: esq, q: esquerda(def) }, boca: pt(def.boca), mira: def.mira - cy, mun: def.pente, puxa: 0, acomp: 0,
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
export function luvas(cor) { const m = new T.MeshStandardMaterial({ color: cor, roughness: .85 }); return [1, -1].map(L => { const g = mao(L, L > 0); g.traverse(o => { if (o.isMesh) o.material = m; }); return g; }); }
export function deArquivo(cena, giro, len) {
  const curta = len < .32; return montarSolta({ nome: 'Arma enviada', giro, len, dupla: curta, punho: [curta ? -.6 : -.4, curta ? -.3 : -.15], apoio: curta ? [-.55, -.42] : [.4, .02], boca: [1, .2], mira: .7, pente: 30, cad: .1, auto: true, dano: 34, coice: 1, recarga: 2.6, peso: 1, vel: 700 }, cena);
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
