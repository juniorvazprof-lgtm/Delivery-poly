// Armas, braços e mãos em primeira pessoa.
// Espaço da arma: -Z é o cano, +Y é para cima, origem no centro.
import * as T from 'three';
import { sombra } from './modelos.js';

const V = (x, y, z) => new T.Vector3(x, y, z), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), nx = V(-1, 0, 0), ny = V(0, -1, 0);
// punho, apoio, boca: [frente, altura] em meia arma. mira: altura da visada. pente: recorte [frente0, frente1, altura0, altura1].
// peso: quanto a arma demora para acompanhar. vel: metros por segundo da bala.
export const ARMAS = [
  { nome: 'Fuzil', no: 'AK', f: X, u: Z, len: .82, fino: .6, punho: [-.42, -.12], apoio: [.5, .1], boca: [1, .28], mira: .56, recorte: [-.08, .42, -9, -.02], pente: 30, cad: .1, auto: true, dano: 34, coice: 1, recarga: 2.9, peso: 1, vel: 715 },
  { nome: 'Submetralhadora', no: 'SMG', f: nx, u: ny, len: .56, fino: .75, punho: [-.8, -.1], apoio: [.5, .2], boca: [1, .37], mira: .66, recorte: [-.24, .32, -9, 0], pente: 32, cad: .07, auto: true, dano: 22, coice: .55, recarga: 2.5, peso: .75, vel: 400 },
  { nome: 'Pistola', no: 'Pistol', f: X, u: Z, len: .21, fino: .62, punho: [-.62, -.28], apoio: [-.55, -.42], dupla: true, boca: [1, .42], mira: .6, tomba: .1, visor: true, pente: 15, cad: .14, dano: 30, coice: .9, recarga: 2.1, peso: .45, vel: 360, salto: 2.6 },
  { nome: 'Espingarda', no: 'Shotgun', f: nx, u: ny, len: .92, punho: [-.42, -.06], apoio: [.62, .0], boca: [1, .14], mira: .27, cartucho: true, pente: 6, cad: .85, dano: 16, chumbos: 9, coice: 2.4, recarga: .85, peso: 1.1, vel: 400 },
  { nome: 'Fuzil de precisão', no: 'Sniper', f: X, u: Z, len: 1.08, punho: [-.56, -.16], apoio: [.3, .05], boca: [1, .14], mira: .36, recorte: [-.32, -.02, -9, -.06], pente: 10, cad: .5, dano: 95, coice: 1.8, recarga: 3.1, peso: 1.35, vel: 850 }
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

// separa os triângulos do carregador para ele poder sair da arma
function recortar(corpo, g, h, r) {
  const pente = new T.Group(), soma = V(0, 0, 0); let n = 0; g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), ms = []; corpo.traverse(m => m.isMesh && ms.push(m));
  for (const m of ms) {
    const mt = inv.clone().multiply(m.matrixWorld), P = m.geometry.attributes.position, I = m.geometry.index, tot = I ? I.count : P.count, a = [], b = [], v = V(0, 0, 0), c = V(0, 0, 0);
    for (let i = 0; i < tot; i += 3) { const t = [0, 1, 2].map(k => I ? I.getX(i + k) : i + k); c.set(0, 0, 0); for (const k of t) c.add(v.fromBufferAttribute(P, k)); c.divideScalar(3).applyMatrix4(mt); const f = -c.z / h, u = c.y / h, dentro = f > r[0] && f < r[1] && u > r[2] && u < r[3]; (dentro ? b : a).push(...t); if (dentro) { soma.add(c); n++; } }
    if (!b.length) continue; const faz = l => { const q = new T.BufferGeometry(); for (const k in m.geometry.attributes) q.setAttribute(k, m.geometry.attributes[k]); q.setIndex(l); return q; };
    const o = new T.Mesh(faz(b), m.material); o.matrixAutoUpdate = false; o.matrix.copy(mt); pente.add(o); m.geometry = faz(a);
  }
  return n ? { pente, centro: soma.divideScalar(n) } : null;
}
function caixinha(cor, w, h, d) { const g = new T.Group(); g.add(new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color: cor, roughness: .5 }))); return g; }

export function montar(def, origem) {
  const eixo = new T.Group(); eixo.add(origem);
  if (def.f) { const d = new T.Vector3().crossVectors(def.f, def.u); eixo.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(d, def.u, def.f.clone().negate()).transpose()); }
  if (def.tomba) eixo.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(X, -def.tomba));
  if (def.giro) eixo.quaternion.copy(def.giro);
  const corpo = new T.Group(); corpo.add(eixo); corpo.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(corpo), s = b.getSize(V(0, 0, 0)), c = b.getCenter(V(0, 0, 0)), k = def.len / s.z;
  eixo.position.sub(c); corpo.scale.set(k * (def.fino || 1), k, k);
  const h = def.len / 2, pt = ([f, a]) => V(0, a * h, -f * h), g = new T.Group(); g.add(corpo);
  let r = def.recorte && recortar(corpo, g, h, def.recorte);
  if (!r) { const e = def.cartucho ? caixinha(0xa32019, .019, .019, .06) : caixinha(0x1d1e21, .02, .1, .032); r = { pente: e, centro: def.cartucho ? V(0, -.045, -.06) : pt(def.punho).add(V(0, -.05, .006)) }; if (!def.cartucho) e.children[0].position.copy(r.centro); r.oculto = true; }
  g.add(r.pente);
  if (def.visor) {                                     // ponto vermelho, como no vídeo
    const v = new T.Group(), q = (x, y, w, a, d = .026) => { const o = new T.Mesh(new T.BoxGeometry(w, a, d), metal); o.position.set(x, y, 0); v.add(o); }; q(0, 0, .03, .008, .04); q(-.0145, .015, .003, .028); q(.0145, .015, .003, .028); q(0, .029, .032, .003);
    const vidro = new T.Mesh(new T.PlaneGeometry(.026, .025), new T.MeshBasicMaterial({ color: 0x9fc4d8, transparent: true, opacity: .1, depthWrite: false })); vidro.position.set(0, .015, 0); v.add(vidro);
    const ponto = new T.Mesh(new T.CircleGeometry(.0011, 10), new T.MeshBasicMaterial({ color: new T.Color(9, .5, .3) })); ponto.position.set(0, .015, .001); v.add(ponto);
    v.position.set(0, def.mira * h - .015, h * .55); g.add(v);
  }
  sombra(g); g.traverse(m => { if (m.isMesh && m.material.isMeshStandardMaterial) m.material.envMapIntensity = .9; });
  const qd = new T.Quaternion(), qe = new T.Quaternion();
  if (def.dupla) qe.setFromEuler(new T.Euler(-.1, -.12, .12)); else qe.setFromEuler(new T.Euler(0, .15, -1.25));
  const esq = pt(def.apoio); if (def.dupla) esq.add(V(-.012, .004, -.012)); else esq.add(V(0, -.012, 0));
  return { def, g, corpo, pente: r.pente, penteC: r.centro, oculto: !!r.oculto, dir: { p: pt(def.punho), q: qd }, esq: { p: esq, q: qe }, boca: pt(def.boca), mira: def.mira * h, mun: def.pente };
}
export function daMalha(soldado, def) { const g = new T.Group(); soldado.getObjectByName(def.no).traverse(m => { if (m.isMesh) g.add(new T.Mesh(m.geometry, m.material)); }); return montar(def, g); }
export function deArquivo(cena, giro, len) {
  const curta = len < .32; return montar({ nome: 'Arma carregada', giro, len, dupla: curta, punho: [curta ? -.6 : -.4, curta ? -.3 : -.15], apoio: curta ? [-.55, -.42] : [.4, .02], boca: [1, .2], mira: .7, pente: 30, cad: .1, auto: true, dano: 34, coice: 1, recarga: 2.6, peso: 1, vel: 700 }, cena);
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
