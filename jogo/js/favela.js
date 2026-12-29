// Mapa "Favela": desenho clássico de CS num morro. Bases em cantos opostos e três caminhos com curvas (viela, escadão e ladeira),
// ligados por dentro da casa, do bar e da casa de cima. O chão tem altura: rua 0, largo 2,4 m, rua de cima 4,8 m.
import * as T from 'three';
import { criarPronto } from './casa.js';

const dentro = (x, z, a, b, c, d) => x > a && x < b && z > c && z < d;
const casas = (x, z) => dentro(x, z, -11.5, -7, .5, 5.6) || dentro(x, z, 1, 5.5, -12.5, -5.5), bar = (x, z) => dentro(x, z, 3, 8, 2, 7.5);
const largos = [[-18, -9, 22, 29], [-18, -11.5, -1, 5.6], [-7, 3, 1.5, 9.2], [8, 18, 2, 11.5], [8, 18, -20, -11], [-18, -11, -12, -5.8], [7, 18, 19, 22.5]];
export const criarFavela = renderer => criarPronto(renderer, {
  nome: 'favela', sol: [-.62, .86, .62], reflexo: [-3, 4.2, 7.6], limites: { x0: -20, x1: 20, z0: -21, z1: 30 }, inicio: new T.Vector3(-13.5, 0, 26.6), pitch: .02, horizonte: true, ceu: [[.40, .47, .56], [.10, .19, .40]], arranque: [30, 30], raioCeu: 160,
  lampadas: [[3.2, 7.62, -9, .06], [-9.2, 5.02, 3, .06], [5.2, 5.1, 3.4, .05], [4.4, 5.1, 6.2, .05], [-11.4, 2.9, 19.8, .05], [-16, 4, 9.1, .05], [-19, 3.9, 11.5, .05], [-7, 7.5, -18.1, .05], [9.5, 7.5, -8.2, .05], [4, 3, 18, .05]],
  lugar(x, z) { return casas(x, z) ? 'sala' : bar(x, z) ? 'cozinha' : largos.some(q => dentro(x, z, ...q)) ? 'rua' : 'beco'; },
  piso(x, z) { return dentro(x, z, 8, 18, -20, -11) ? 'grama' : casas(x, z) || bar(x, z) ? 'azulejo' : 'cimento'; }
});
