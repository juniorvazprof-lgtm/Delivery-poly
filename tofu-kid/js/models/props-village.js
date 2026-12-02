// Peças modulares do mundo "Vila das Cerejeiras" (ref: refs/vila.jpg).
import * as THREE from 'three';
import { PAL, mat, mesh, box, cyl, sphere, group } from './util.js';

/** Bloco de terreno: topo de grama + lateral de terra. 1 unidade = 1 tile. */
export function terrainBlock(w, h, d, top = PAL.grass) {
  return group(
    box(w, h, d, PAL.dirt, 0, h / 2, 0),
    box(w + 0.06, 0.18, d + 0.06, top, 0, h, 0),
  );
}

export function cherryTree(scale = 1) {
  const g = group();
  const trunk = cyl(0.08, 0.13, 1.1, '#6B4630', 0, 0.55, 0, 6, { flat: true });
  const branch = cyl(0.04, 0.06, 0.5, '#6B4630', 0.15, 1.0, 0, 5, { flat: true }); branch.rotation.z = -0.7;
  g.add(trunk, branch);
  const puffs = [[0, 1.45, 0, 0.55], [-0.45, 1.25, 0.1, 0.4], [0.45, 1.3, -0.05, 0.42], [0.1, 1.2, 0.35, 0.38], [-0.1, 1.75, -0.1, 0.35]];
  for (const [x, y, z, r] of puffs) g.add(sphere(r, Math.random() < 0.5 ? PAL.sakura : PAL.sakuraDark, x, y, z, 1));
  g.scale.setScalar(scale);
  return g;
}

export function torii() {
  const g = group();
  for (const s of [-1, 1]) {
    g.add(cyl(0.07, 0.08, 1.4, PAL.red, s * 0.55, 0.7, 0, 8));
    g.add(cyl(0.1, 0.1, 0.1, PAL.black, s * 0.55, 0.05, 0, 8));
  }
  g.add(box(1.4, 0.08, 0.14, PAL.red, 0, 1.15, 0));
  const kasagi = box(1.7, 0.1, 0.2, PAL.black, 0, 1.42, 0);
  g.add(box(1.6, 0.1, 0.18, PAL.red, 0, 1.34, 0), kasagi);
  g.add(box(0.08, 0.2, 0.08, PAL.red, 0, 1.24, 0));
  return g;
}

export function stoneLantern() {
  const c = PAL.stone;
  return group(
    box(0.3, 0.08, 0.3, c, 0, 0.04, 0, { flat: true }),
    cyl(0.06, 0.07, 0.35, c, 0, 0.25, 0, 6, { flat: true }),
    box(0.26, 0.06, 0.26, c, 0, 0.45, 0),
    box(0.2, 0.18, 0.2, '#FFE7A8', 0, 0.57, 0, { emissive: '#8a6a20' }),
    mesh(new THREE.ConeGeometry(0.24, 0.16, 4), mat(c, { flat: true }), 0, 0.74, 0),
    sphere(0.04, c, 0, 0.84, 0, 0),
  );
}

export function house() {
  const g = group();
  g.add(box(2.2, 1.2, 1.6, PAL.wood, 0, 0.6, 0));
  // tábuas verticais
  for (let x = -1; x <= 1; x += 0.25) g.add(box(0.03, 1.2, 0.02, PAL.woodDark, x, 0.6, 0.81));
  g.add(box(0.5, 0.8, 0.04, PAL.woodDark, 0.4, 0.4, 0.82), box(0.45, 0.3, 0.04, '#3A2A20', -0.5, 0.75, 0.82));
  // telhado em prisma
  const shape = new THREE.Shape([new THREE.Vector2(-1.45, 0), new THREE.Vector2(1.45, 0), new THREE.Vector2(0, 0.85)]);
  const roof = mesh(new THREE.ExtrudeGeometry(shape, { depth: 2.1, bevelEnabled: false }), mat(PAL.roof, { flat: true }), 0, 1.2, -1.05);
  g.add(roof, box(3.0, 0.08, 0.1, '#33333F', 0, 2.05, 0));
  g.add(box(2.4, 0.15, 1.8, PAL.woodDark, 0, 0.07, 0));
  return g;
}

export function fence(len = 3) {
  const g = group();
  for (let x = 0; x <= len; x += 0.25) g.add(cyl(0.025, 0.025, 0.45, '#C9A15F', x, 0.22, 0, 5));
  g.add(box(len, 0.04, 0.04, '#B88F4F', len / 2, 0.35, 0), box(len, 0.04, 0.04, '#B88F4F', len / 2, 0.15, 0));
  return g;
}

/** Campo de arroz com brotos em InstancedMesh. */
export function riceField(w = 4, d = 3) {
  const g = group(box(w, 0.1, d, '#7FAE5C', 0, 0.05, 0));
  const blade = new THREE.ConeGeometry(0.03, 0.3, 3);
  const n = Math.floor(w * 4) * Math.floor(d * 3);
  const inst = new THREE.InstancedMesh(blade, mat(PAL.bamboo, { flat: true }), n);
  const m = new THREE.Matrix4(); let i = 0;
  for (let x = 0; x < Math.floor(w * 4); x++) for (let z = 0; z < Math.floor(d * 3); z++) {
    m.makeRotationZ((Math.random() - 0.5) * 0.4);
    m.setPosition(-w / 2 + 0.12 + x / 4, 0.25, -d / 2 + 0.15 + z / 3);
    inst.setMatrixAt(i++, m);
  }
  g.add(inst);
  return g;
}

export function bridge(len = 2.4) {
  const g = group();
  const arch = (x) => Math.sin((x / len) * Math.PI) * 0.35;
  for (let x = 0; x < len; x += 0.2) {
    const p = box(0.18, 0.06, 1.0, PAL.wood, x - len / 2 + 0.1, 0.4 + arch(x + 0.1), 0);
    g.add(p);
  }
  for (const z of [-0.48, 0.48]) {
    for (let x = 0; x <= len; x += len / 4) g.add(box(0.1, 0.5, 0.1, PAL.woodDark, x - len / 2, 0.55 + arch(x), z));
    const rail = box(len, 0.06, 0.06, PAL.woodDark, 0, 0.85 + 0.2, z); g.add(rail);
  }
  return g;
}

export function rock(s = 0.3) {
  const r = sphere(s, PAL.stone, 0, s * 0.4, 0, 0); r.scale.y = 0.6; r.rotation.y = Math.random() * 3; return r;
}

export function water(w, d) {
  const m = box(w, 0.1, d, PAL.water, 0, 0, 0, { flat: true, opacity: 0.9 });
  return m;
}

// ---------- Fundo ----------
export function fujiMountain() {
  return group(
    mesh(new THREE.ConeGeometry(9, 6, 7), mat('#6E6A8E', { flat: true }), 0, 3, 0),
    mesh(new THREE.ConeGeometry(3.2, 2.2, 7), mat('#F5F3FA', { flat: true }), 0, 4.95, 0),
  );
}

export function hill(r = 4, color = PAL.grassDark) {
  const h = sphere(r, color, 0, 0, 0, 2, {}); h.scale.y = 0.55; return h;
}

export function cloud() {
  const g = group();
  for (const [x, y, s] of [[0, 0, 1], [0.9, -0.1, 0.7], [-0.9, -0.15, 0.65], [0.3, 0.3, 0.6]]) {
    const p = sphere(s, '#F7D4DE', x, y, 0, 0, { flat: true, emissive: '#5a3040' }); p.scale.set(1.6, 0.45, 0.8); g.add(p);
  }
  return g;
}
