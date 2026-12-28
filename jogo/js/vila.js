// Mapa "Vila": 60 x 46 m, três corredores (beco, rua da feira, oficina) ligados por travessas, com bar, casa e oficina abertos.
import * as T from 'three';
import { criarPronto } from './casa.js';

const V = (x, z) => new T.Vector3(x, 0, z), dentro = (x, z, a, b, c, d) => x > a && x < b && z > c && z < d;
const RONDA = [[7, -20.5], [5, -17], [10, -13.5], [6.8, -9.5], [6.8, -5], [6.6, 0.5], [6.5, 5], [4, 12], [8.5, 12], [1, 6.8], [-0.6, -0.8], [-1, -5], [-7.5, -3.6], [-12.6, -6.5], [-17.5, -5], [-16, 0.5], [-18.5, 5.5], [-20, -10.5], [-15.5, -11.8], [-17, -18.5], [-20, -20], [-9, -18.6], [-3, -18.8], [1, -13], [-1.6, -9.2], [-7, -11.4], [-8.6, -13.5], [-5.6, -13.4], [-5, 7], [-3, 0.8], [-8.2, 2], [-11.2, 0.8], [-11.8, 4.2], [-12, 12], [-18, 11.5], [-26.5, 12.3], [-21.5, 8.6], [-1, 12.5], [13.6, 10.6], [18, 10.6], [27.5, 12.4], [28, 5.5], [28, -4], [27.8, -11], [27.5, -15], [22.5, -16.5], [18, -18.5], [13, -15.5], [13.8, -8], [21.5, -1], [23, -9], [16.5, -0.5], [16.5, 3.6], [23, 5.8], [12.9, 11.6]].map(([x, z]) => V(x, z));
export const criarVila = renderer => criarPronto(renderer, {
  nome: 'vila', sol: [-.62, .78, .80], reflexo: [-3.6, 1.6, 5], limites: { x0: -30, x1: 30, z0: -23, z1: 23 }, ronda: RONDA, inicio: V(7, 21.4), pitch: -.03,
  lampadas: [[-5.2, 2.69, 1, .05], [-5.2, 2.69, 5.4, .05], [-11.5, 3.24, .5, .06], [-11.5, 3.24, 5.6, .06], [-.5, 2.84, -12.4, .06], [-7.6, 2.84, -10.2, .06], [-9.6, 2.84, -14.8, .06], [-5, 2.84, -14.8, .06], [15, 3.33, 5.2, .08], [22, 3.33, 5, .08], [19, 3.33, -9.8, .08]],
  lugar(x, z) {
    if (dentro(x, z, -14, -2, -2, 8)) return x > -9 ? 'cozinha' : z < 3 ? 'banheiro' : 'deposito';
    if (dentro(x, z, -12, 2, -17, -8)) return x > -3 ? 'sala' : 'quarto';
    if (dentro(x, z, 12, 26, -12, 8)) return z < 2 ? 'galpao' : 'deposito';
    return dentro(x, z, 2, 12, -23, 23) || z > 8 ? 'rua' : 'beco';
  },
  piso(x, z) {
    if (dentro(x, z, -14, -2, -2, 8)) return x < -9 && z > 3 ? 'cimento' : 'azulejo';
    if (dentro(x, z, -12, 2, -17, -8)) return x > -3 ? 'azulejo' : 'madeira';
    return dentro(x, z, -30, -22, 3, 8) ? 'grama' : 'cimento';
  }
});
