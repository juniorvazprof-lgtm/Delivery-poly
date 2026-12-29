// Mapa "Favela": Alto do Sol, feito sobre a planta de circulação de 100 × 100 m. A base de ataque fica embaixo (0 m), a de defesa em cima (+12 m).
// Três subidas de becos (ladeira até a quadra A, escadaria até o bar, escadão até a laje B) e ligações de 0,90 a 1,20 m entre elas.
import * as T from 'three';
import { criarPronto } from './casa.js';

const dentro = (x, z, a, b, c, d) => x > a && x < b && z > c && z < d;
const QUADRA = [-41.5, -26.5, -19, -9], LAJE = [28, 38, -17, -9], BAR = [-4, 2, -4.5, .5], abertos = [QUADRA, LAJE, [-4.5, 6.5, 39, 45], [-7, 3, -45, -39]];
export const criarFavela = renderer => criarPronto(renderer, {
  nome: 'favela', sol: [-.50, 1.25, .56], reflexo: [-34, 8, -14], limites: { x0: -50, x1: 50, z0: -50, z1: 50 }, inicio: new T.Vector3(.6, 0, 41.6), pitch: .02, horizonte: true, ceu: [[.40, .47, .56], [.10, .19, .40]], arranque: [70, 66], raioCeu: 160,
  lugar(x, z) { return abertos.some(q => dentro(x, z, ...q)) || dentro(x, z, ...BAR) ? 'rua' : 'beco'; },
  piso(x, z) { return dentro(x, z, ...BAR) ? 'azulejo' : 'cimento'; }
});
