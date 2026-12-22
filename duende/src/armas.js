// Modelos das quatro armas especiais.
import * as T from 'three'; import { Peca } from './herois.js';
const { PI, sin, cos } = Math;
export const COR_ARMA = { estrela: '#ffcf4a', raio: '#59f0c0', globo: '#8fd8ff', foguete: '#ff5a4a' };
export function criaArma(tipo) {
  const r = new T.Group(), p = new Peca();
  if (tipo === 'estrela') {
    const s = new T.Shape(); for (let k = 0; k < 10; k++) { const a = k * PI / 5, q = k % 2 ? .17 : .36; s[k ? 'lineTo' : 'moveTo'](sin(a) * q, cos(a) * q); } s.closePath();
    p.poe('brilhante', new T.ExtrudeGeometry(s, { depth: .06, bevelEnabled: true, bevelSize: .035, bevelThickness: .05, bevelSegments: 3 }).translate(0, 0, -.03), '#ffbe2e').esf('#fff3b8', 0, 0, .1, .075, { mat: 'luzA', n: 10 }).esf('#fff3b8', 0, 0, -.1, .075, { mat: 'luzB', n: 10 });
  } else if (tipo === 'raio') {
    const C = ['#ff3b4e', '#ffd13a', '#3df08a', '#4db8ff', '#ff7ad9']; p.anel('#14503c', 0, 0, 0, .27, .05, { rot: [0, 0, 0] }).anel('#1d6b50', .02, .01, .06, .25, .035, { rot: [.25, .2, 0] });
    for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2; p.esf(C[k % 5], sin(a) * .33, cos(a) * .33, .04, .055, { e: [1, 1.3, 1], rot: [0, 0, -a], mat: k % 2 ? 'luzA' : 'luzB', n: 10 }); } p.poe('brilhante', new T.BoxGeometry(.12, .16, .09), '#e9eefc', new T.Matrix4().makeTranslation(.27, -.2, .03));
  } else if (tipo === 'globo') {
    p.torno('#8c2433', [[0, 0], [.24, 0], [.26, .05], [.2, .14], [0, .14]], { y: -.3 }).anel('#ffc53a', 0, -.24, 0, .245, .022, { mat: 'brilhante' }).esf('#f4f8ff', 0, -.06, 0, .2, { e: [1, .4, 1] }).torno('#2b8a5a', [[.12, 0], [.05, .1], [.09, .1], [.03, .2], [.05, .2], [0, .28]], { y: -.02, n: 10 }).esf('#ffe066', 0, .27, 0, .03, { mat: 'luzA', n: 8 });
    r.add(new T.Mesh(new T.SphereGeometry(.27, 24, 16), new T.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: .28, roughness: .05, metalness: .1, depthWrite: false })).translateY(.05));
  } else {
    p.torno('#d8263a', [[0, -.34], [.13, -.34], [.15, -.2], [.15, .2], [.11, .32], [0, .32]], { rot: [PI / 2, 0, 0] }).torno('#fff4e2', [[.155, 0], [.155, .09]], { rot: [PI / 2, 0, 0], z: -.1 }).torno('#fff4e2', [[.153, 0], [.153, .09]], { rot: [PI / 2, 0, 0], z: .1 }).torno('#ffc53a', [[.12, 0], [.07, .13], [0, .22]], { rot: [PI / 2, 0, 0], z: .31, mat: 'brilhante' }).torno('#5a4a5c', [[.07, 0], [.12, .08]], { rot: [PI / 2, 0, 0], z: -.42 });
    for (let k = 0; k < 3; k++) { const a = k * PI * 2 / 3; p.poe('pano', new T.BoxGeometry(.03, .17, .2), '#2e9a4b', new T.Matrix4().makeRotationZ(a).multiply(new T.Matrix4().makeTranslation(0, .2, -.26))); }
  }
  p.em(r); return r;
}
