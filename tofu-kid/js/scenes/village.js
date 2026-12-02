// Diorama "Vila das Cerejeiras" montado com as peças modulares.
import * as V from '../models/props-village.js';
import { createTofuKid, createDaruma, createCoin } from '../models/characters.js';
import { group } from '../models/util.js';

export const sky = ['#8C86C9', '#C9A3C8', '#F2C4C4'];

export function buildVillage() {
  const g = group(), anim = [];
  const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); if (o.userData.update) anim.push(o); return o; };

  // fundo
  put(V.fujiMountain(), 14, -1, -40);
  [[-20, -28, 9], [-8, -30, 8], [4, -32, 9], [18, -26, 8], [-14, -18, 5], [10, -18, 5]]
    .forEach(([x, z, r], i) => put(V.hill(r, i % 2 ? '#7FAF62' : '#6FA357'), x, 0, z));
  [[-12, 14, -30], [0, 16, -34], [16, 15, -30]].forEach(([x, y, z]) => put(V.cloud(), x, y, z).scale.setScalar(1.5));

  // terraços
  put(V.terrainBlock(10, 1.4, 3), -4, 0, -6);
  put(V.terrainBlock(12, 0.9, 3), 6, 0, -5);
  put(V.terrainBlock(10, 0.6, 4), -5, -0.6, -1.5);
  put(V.terrainBlock(8, 0.6, 4), 8.5, -0.6, -1.5);
  put(V.terrainBlock(7, 0.4, 3), -5, -1.4, 2.5);
  put(V.terrainBlock(7, 0.4, 3), 8.5, -1.4, 2.5);

  put(V.house(), -5, 1.6, -6.4);
  put(V.fence(3), -3.6, 1.6, -4.9);
  put(V.torii(), 0.2, 1.6, -4.8);
  put(V.riceField(5, 2.5), -6, 0.05, -1.3);
  put(V.riceField(5, 2.5), 8, 0.05, -1.3);
  put(V.bridge(2.6), 2.2, -1.2, 1.5, 0);
  put(V.water(3, 8), 2.2, -1.3, 0);

  [[-9, 1.6, -6], [-1.5, 1.6, -6.6], [10, 1.1, -5.5], [-10, -0.5, 2.2], [11, -0.5, 2.2]]
    .forEach(([x, y, z], i) => put(V.cherryTree(0.9 + (i % 3) * 0.2), x, y, z));
  [[-0.6, 0, -2.5], [1.4, 1.1, -4.4], [-1.2, -0.9, 1], [5.6, -0.9, 0.9]]
    .forEach(([x, y, z]) => put(V.stoneLantern(), x, y, z));
  put(V.rock(0.3), 7, -0.9, 1.8);

  // personagens e moedas
  const tofu = put(createTofuKid(), -1.5, 1.6, -4.5); tofu.userData.mode = 'run';
  put(createDaruma(), 6.5, -0.9, 1.5);
  [[0.8, 2.9], [1.8, 2.6], [2.8, 2.1], [3.8, 1.6]].forEach(([x, y]) => put(createCoin(), x, y, -4));

  return { group: g, anim, focus: [1, 0.8, 0] };
}
