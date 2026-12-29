// Mapa "Favela": morro com três caminhos até o alto (viela, escadão e ladeira) ligados por becos. O chão tem altura: rua 0, largo 2,4 m, campinho 4,8 m.
import * as T from 'three';
import { criarPronto } from './casa.js';

const dentro = (x, z, a, b, c, d) => x > a && x < b && z > c && z < d;
export const criarFavela = renderer => criarPronto(renderer, {
  nome: 'favela', sol: [-.62, .86, .62], reflexo: [-5, 4.2, 4], limites: { x0: -20, x1: 20, z0: -21, z1: 30 }, inicio: new T.Vector3(0, 0, 28.4), pitch: .02, horizonte: true, ceu: [[.40, .47, .56], [.10, .19, .40]], arranque: [36, 22], raioCeu: 160,
  lampadas: [[-10.9, 5.02, 2.6, .06], [10.2, 5.1, 3.4, .05], [10.2, 5.1, 6.4, .05], [0, 7.62, -9, .06], [-18.9, 3.9, 10.1, .05], [-13.9, 3.9, 10.3, .05], [-7.1, 4.9, 12.2, .05], [8.9, 4.6, 12.6, .05], [7.1, 7.4, -1.4, .05], [12.3, 5.2, 8.9, .05]],
  lugar(x, z) {
    if (dentro(x, z, -13.8, -8, -.6, 5.6) || dentro(x, z, -3, 3, -11, -7)) return 'sala'; if (dentro(x, z, 8, 14.5, 2, 8)) return 'cozinha';
    return z > 15 || z < -15 || dentro(x, z, -8, 2.6, 1, 10.2) || x > 14.5 ? 'rua' : 'beco';
  },
  piso(x, z) { if (dentro(x, z, -14, 14, -21, -11)) return 'grama'; return dentro(x, z, -13.8, -8, -.6, 5.6) || dentro(x, z, -3, 3, -11, -7) || dentro(x, z, 8, 14.5, 2, 8) ? 'azulejo' : 'cimento'; }
});
