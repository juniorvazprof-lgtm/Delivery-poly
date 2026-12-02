// Diorama "Rua Neon" montado com as peças modulares.
import * as THREE from 'three';
import * as C from '../models/props-city.js';
import { cloud } from '../models/props-village.js';
import { createTofuKid, createDaruma, createCoin } from '../models/characters.js';
import { group } from '../models/util.js';

export const sky = ['#5B3AA8', '#C8509E', '#FF9E5E'];

export function buildCity() {
  const g = group(), anim = [];
  const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); if (o.userData.update) anim.push(o); return o; };

  put(C.skyline(70, 3), 0, -0.2, -22);
  put(C.skyline(60, 7), 0, -0.2, -14).scale.y = 0.7;
  [[-10, 11, -25], [6, 12, -28], [16, 9, -24]].forEach(([x, y, z]) => put(cloud(), x, y, z).scale.setScalar(1.4));

  put(C.street(30), 0, 0, 3.5);
  put(C.sidewalk(30), 0, 0, 0.3);

  put(C.martStore(), -3, 0.2, -1.2);
  put(C.vendingMachine(), -5.6, 0.2, -0.2);
  put(C.rooftopBuilding(5, 1.6, 2.4), 5, 0.2, -1.3);
  put(C.rooftopBuilding(3, 2.6, 2.4), 9, 0.2, -1.6);
  put(C.acUnit(), 9.2, 2.85, -1.6);
  put(C.ladder(2.6), 10.2, 0.2, -0.38);
  put(C.pipe([[3, 0.3, -0.05], [3, 1.4, -0.05], [3.6, 1.6, -0.05]]), 0, 0, 0);
  put(C.pipe([[7, 1.6, -0.3], [7.4, 1.9, -0.3], [7.4, 2.3, -0.8]], 0.06), 0, 0, 0);

  const poles = [[-8, -2.5], [1.5, -2.5], [12, -2.5]];
  poles.forEach(([x, z]) => put(C.utilityPole(), x, 0.2, z));
  for (let i = 0; i < poles.length - 1; i++) for (const dy of [5.3, 4.9]) {
    g.add(C.wire(new THREE.Vector3(poles[i][0] - 0.5, dy, -2.5), new THREE.Vector3(poles[i + 1][0] - 0.5, dy, -2.5), 0.7));
    g.add(C.wire(new THREE.Vector3(poles[i][0] + 0.5, dy, -2.5), new THREE.Vector3(poles[i + 1][0] + 0.5, dy, -2.5), 0.8));
  }

  const tofu = put(createTofuKid(), -1.8, 2.75, -1); tofu.userData.mode = 'run';
  put(createDaruma(), 4.2, 1.95, -0.8);
  [[0, 3.3], [1, 3.1], [2, 2.7], [3, 2.4]].forEach(([x, y]) => put(createCoin(), x, y, -1));

  return { group: g, anim, focus: [1.5, 1.6, 0] };
}
