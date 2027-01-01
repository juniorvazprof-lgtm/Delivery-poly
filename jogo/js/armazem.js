// Mapa "Armazém 07": terminal portuário de 72 x 60 m, em medidas do projeto. Cais ao norte, galpão de 48 x 40 m no meio, pátio ao sul.
// Os dois lados são o mesmo desenho girado 180 graus: base azul a oeste, vermelha a leste.
import * as T from 'three';
import { criarPronto } from './casa.js';

const V = (x, z) => new T.Vector3(x, 0, z), dentro = (x, z) => Math.abs(x) < 24 && Math.abs(z) < 20;
const RONDA = [[-25.4, -11], [-25.4, -22], [-12, -22.1], [0, -22.4], [12, -22.1], [25.4, -22], [25.4, -11], [-22, -13], [-16, -15], [-5, -13], [-4.4, -18], [3, -15], [10.5, -12], [16, -16], [-22.5, -1.5], [-21, -7], [-8.5, -6.6], [-1, -3.2], [0, 0], [1, 3.2], [8.5, 6.6], [21, 7], [22.5, 1.5], [-25, 13], [-16, 16], [-10.5, 12], [-3, 12.5], [-3, 18], [4.4, 13], [5, 18], [11, 15], [22, 13], [25.4, 12], [-25.4, 22], [-12, 22.1], [0, 22.4], [12, 22.1], [25.4, 22]].map(([x, z]) => V(x, z));
const ROTAS = Object.fromEntries(Object.entries({
  'cais': [[-32, 0], [-25.4, -11], [-25.4, -22], [-12, -22.1], [0, -22.4], [12, -22.1], [25.4, -22], [25.4, -11], [32, 0]],
  'galpao norte': [[-32, 0], [-25.4, -12], [-22, -13], [-16, -15], [-5, -13], [-4.4, -18], [3, -15], [3, -12], [10.5, -12], [16, -16], [25, -13], [32, 0]],
  'triagem': [[-32, 0], [-22.5, -1.5], [-21, -7], [-8.5, -6.6], [-1, -3.2], [0, 0], [1, 3.2], [8.5, 6.6], [21, 7], [22.5, 1.5], [32, 0]],
  'galpao sul': [[-32, 0], [-25, 13], [-16, 16], [-10.5, 12], [-3, 12.5], [-3, 18], [4.4, 13], [5, 18], [11, 15], [22, 13], [25.4, 12], [32, 0]],
  'patio': [[-32, 0], [-25.4, 11], [-25.4, 22], [-12, 22.1], [0, 22.4], [12, 22.1], [25.4, 22], [25.4, 11], [32, 0]]
}).map(([k, a]) => [k, a.map(([x, z]) => V(x, z))]));
// o jogador fica no fundo da base, com os colegas à frente e dos lados. Nenhum destes pontos enxerga o outro lado
const AZUL = [[-32.4, 1.3], [-33, -3], [-33, 3.2], [-31, -5], [-31, 5], [-34, 0]].map(([x, z]) => V(x, z)), VERM = AZUL.map(p => V(-p.x, -p.z));
const caixa = [[-23.8, 0, -19.8], [23.8, 9.2, 19.8]], centro = [0, 2.2, 0];
export const criarArmazem = renderer => criarPronto(renderer, {
  nome: 'armazem', sol: [-.70, .50, -.34], reflexo: centro, reflexoFora: [0, 1.6, -25], limites: { x0: -36, x1: 36, z0: -30, z1: 30 }, ronda: RONDA, inicio: V(-34, 0), pitch: -.03, bases: [V(-34, 0), V(34, 0)], rotas: ROTAS,
  formacao: [{ p: V(-34, 0), lado: 1, giro: Math.PI / 2, nascem: AZUL }, { p: V(34, 0), lado: -1, giro: -Math.PI / 2, nascem: VERM }],
  panorama: true, raioCeu: 110, agua: { x0: -130, x1: 130, z0: -130, z1: -30.45, y: -1.5 }, telhas: z => 10.5 - 3.5 * Math.abs(z) / 20.2 + .01,
  molhado: { piso07: { caixa, centro, poca: [.657, 0] }, patio07: { poca: [.682, 0] } },
  lampadas: [-16, 0, 16].flatMap(x => [-12, 0, 12].map(z => [x, 5.93, z, .11])),
  lugar: (x, z) => dentro(x, z) ? 'galpao' : 'rua', piso: () => 'cimento'
});
