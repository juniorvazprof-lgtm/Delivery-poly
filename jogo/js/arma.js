// Armas em primeira pessoa. Espaço local: -Z é o cano, +Y é para cima, origem no centro.
import * as T from 'three';
import { sombra } from './modelos.js';

const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1), nx = X.clone().negate(), ny = Y.clone().negate();
// punho, apoio e boca: [frente, altura] em meia arma. mira: altura da linha de visada.
export const ARMAS = [
  { nome: 'Fuzil', no: 'AK', f: X, u: Z, len: .82, fino: .6, punho: [-.42, -.12], apoio: [.42, .06], boca: [1, .28], mira: .56, pente: 30, cad: .1, auto: true, dano: 34, coice: 1, recarga: 2.2 },
  { nome: 'Submetralhadora', no: 'SMG', f: nx, u: ny, len: .56, fino: .75, punho: [-.8, -.1], apoio: [.42, .16], boca: [1, .37], mira: .66, pente: 32, cad: .07, auto: true, dano: 22, coice: .6, recarga: 1.9 },
  { nome: 'Pistola', no: 'Pistol', f: X, u: Z, len: .23, fino: .75, punho: [-.62, -.3], apoio: [-.45, -.5], boca: [1, .42], mira: .78, pente: 15, cad: .14, dano: 30, coice: .8, recarga: 1.5 },
  { nome: 'Espingarda', no: 'Shotgun', f: nx, u: ny, len: .92, punho: [-.42, -.06], apoio: [.62, .02], boca: [1, .14], mira: .27, pente: 6, cad: .85, dano: 16, chumbos: 9, coice: 2.4, recarga: 2.8 },
  { nome: 'Fuzil de precisão', no: 'Sniper', f: X, u: Z, len: 1.08, punho: [-.56, -.16], apoio: [.3, .03], boca: [1, .14], mira: .36, pente: 10, cad: .5, dano: 95, coice: 1.8, recarga: 2.6 }
];

const luva = new T.MeshStandardMaterial({ color: 0x24262a, roughness: .9 }), manga = new T.MeshStandardMaterial({ color: 0x3d4434, roughness: 1 });
function braco(mao, cotovelo, lado) {
  const g = new T.Group(), d = cotovelo.clone().sub(mao), l = d.length(), q = new T.Quaternion().setFromUnitVectors(Y, d.clone().normalize());
  const parte = (geo, m, y, sx = 1, sz = 1) => { const o = new T.Mesh(geo, m); o.position.copy(mao).addScaledVector(d, y); o.quaternion.copy(q); o.scale.set(sx, 1, sz); g.add(o); };
  parte(new T.CylinderGeometry(.062, .04, l * .86, 14), manga, .57); parte(new T.CylinderGeometry(.043, .041, .035, 14), luva, .14);
  parte(new T.CapsuleGeometry(.034, .045, 5, 12), luva, .03, 1.15, .85);
  for (let i = 0; i < 4; i++) {            // dedos fechados em volta da arma
    const o = new T.Mesh(new T.CapsuleGeometry(.0105, .034, 4, 8), luva); o.position.set(mao.x - lado * .012, mao.y + .024 - i * .017, mao.z - .034); o.rotation.set(.1, 0, Math.PI / 2 - lado * .25); g.add(o);
  }
  const p = new T.Mesh(new T.CapsuleGeometry(.012, .032, 4, 8), luva); p.position.set(mao.x - lado * .03, mao.y + .026, mao.z - .008); p.rotation.x = 1.2; g.add(p);
  return g;
}

export function montar(def, origem) {
  // gira o modelo para o padrão do jogo e normaliza o tamanho
  const eixo = new T.Group(); eixo.add(origem);
  if (def.f) { const d = new T.Vector3().crossVectors(def.f, def.u); eixo.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(d, def.u, def.f.clone().negate()).transpose()); }
  if (def.giro) eixo.quaternion.copy(def.giro);
  const corpo = new T.Group(); corpo.add(eixo); corpo.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(corpo), s = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3()), k = def.len / s.z;
  eixo.position.sub(c); corpo.scale.set(k * (def.fino || 1), k, k);
  const h = def.len / 2, pt = ([f, a], x = 0) => new T.Vector3(x, a * h, -f * h);
  const g = new T.Group(); g.add(corpo); sombra(corpo);
  const punho = pt(def.punho), apoio = pt(def.apoio);
  g.add(sombra(braco(punho, punho.clone().add(new T.Vector3(.17, -.26, .36)), 1)));
  const esq = sombra(braco(apoio, apoio.clone().add(new T.Vector3(-.24, -.3, .3)), -1)); g.add(esq);
  return { def, g, esq, corpo, punho, boca: pt(def.boca), mira: def.mira * h, mun: def.pente };
}
export function daMalha(soldado, def) {       // tira a arma de dentro do modelo do soldado
  const g = new T.Group(); soldado.getObjectByName(def.no).traverse(m => { if (m.isMesh) g.add(new T.Mesh(m.geometry, m.material)); }); return montar(def, g);
}
export function deArquivo(cena, giro, len) {
  return montar({ nome: 'Arma carregada', giro, len, punho: [-.4, -.15], apoio: [.4, .02], boca: [1, .2], mira: .5, pente: 30, cad: .1, auto: true, dano: 34, coice: 1, recarga: 2.2 }, cena);
}
