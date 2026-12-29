// Mapa "Favela": Alto do Sol, feito sobre a planta de circulação de 100 × 100 m. A base de ataque fica embaixo (0 m), a de defesa em cima (+12 m).
// Planta V5: ladeira até a quadra A, centro até o bar e escadão até a laje B, todos com 2,80 m; ligações de 1,80 a 2,50 m e a travessa alta (+9 m) atrás do bar.
import * as T from 'three';
import { criarPronto } from './casa.js';

const dentro = (x, z, a, b, c, d) => x > a && x < b && z > c && z < d;
const QUADRA = [-29, -13, -12.5, -1.5], LAJE = [14.5, 27.5, -12, -2], BAR = [-5, 5, -6, 2], abertos = [QUADRA, LAJE, [-6.5, 6.5, 28.5, 35.5], [-6, 6, -38, -32]];
export const criarFavela = renderer => criarPronto(renderer, {
  nome: 'favela', sol: [-.50, 1.25, .56], reflexo: [-20, 8, -7], limites: { x0: -50, x1: 50, z0: -50, z1: 50 }, inicio: new T.Vector3(0, 0, 32), pitch: .02, horizonte: true, ceu: [[.40, .47, .56], [.10, .19, .40]], arranque: [70, 66], raioCeu: 160,
  lugar(x, z) { return abertos.some(q => dentro(x, z, ...q)) || dentro(x, z, ...BAR) ? 'rua' : 'beco'; },
  piso(x, z) { return dentro(x, z, ...BAR) ? 'azulejo' : 'cimento'; }
});
