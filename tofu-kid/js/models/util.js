// Helpers de modelagem low-poly: materiais em cache e primitivas posicionadas.
import * as THREE from 'three';

export const PAL = {
  cream: '#FFF4DC', cheek: '#FF8FA3', red: '#E8262B', teal: '#19C3C3', white: '#FFFFFF',
  black: '#1B1B22', gold: '#FFC93C', wood: '#8A5A3B', woodDark: '#5E3B25', bamboo: '#4FB06D',
  grass: '#8DBF6A', grassDark: '#6FA357', dirt: '#8C6448', path: '#D9BE96', stone: '#9C9A94',
  sakura: '#F4B6C8', sakuraDark: '#E79AB2', roof: '#4A4A5C', water: '#4C8FD6',
  neonPink: '#FF3FA4', neonCyan: '#2EF2FF', concrete: '#8E8597', asphalt: '#5E5868', wall: '#C9A27E',
};

const cache = new Map();
/** Material Lambert reaproveitado por cor/opções. */
export function mat(color, { flat = false, emissive = null, opacity = 1, map = null } = {}) {
  const key = `${color}|${flat}|${emissive}|${opacity}|${map ? map.uuid : ''}`;
  if (!cache.has(key)) {
    cache.set(key, new THREE.MeshLambertMaterial({
      color, flatShading: flat, map,
      emissive: emissive ?? '#000000',
      transparent: opacity < 1, opacity,
    }));
  }
  return cache.get(key);
}

export function mesh(geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  return m;
}

export const box = (w, h, d, color, x, y, z, o) => mesh(new THREE.BoxGeometry(w, h, d), mat(color, o), x, y, z);
export const cyl = (rt, rb, h, color, x, y, z, seg = 8, o) =>
  mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, o), x, y, z);
export const sphere = (r, color, x, y, z, detail = 1, o = { flat: true }) =>
  mesh(new THREE.IcosahedronGeometry(r, detail), mat(color, o), x, y, z);

export function group(...children) {
  const g = new THREE.Group();
  children.forEach((c) => c && g.add(c));
  return g;
}

/** Textura desenhada num canvas (rostos, letreiros). */
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Sombra "blob" (círculo escuro) — o GDD proíbe sombras em tempo real. */
let blobTex;
export function blobShadow(radius = 0.5) {
  blobTex ??= canvasTex(64, 64, (g, w) => {
    const grd = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    grd.addColorStop(0, 'rgba(0,0,0,0.45)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, w);
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.01;
  return m;
}
